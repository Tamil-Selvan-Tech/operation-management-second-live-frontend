import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom'
import html2pdf from 'html2pdf.js'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { getCountries, getStatesOfCountry, getCitiesOfState } from '@countrystatecity/countries-browser'
import {
  Bell,
  BookOpen,
  ArrowLeft,
  CircleUserRound,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  LayoutDashboard,
  LayoutGrid,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Layers3,
  LogOut,
  Loader2,
  Mail,
  MoreVertical,
  RefreshCcw,
  Shield,
  Users,
  
  CheckCircle2,
  Eye,
  Code2,
  CircleDot,
  CalendarDays,
  CheckCheck,
  Monitor,
  Clock3,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  IndianRupee,
  FileText,
  FileSpreadsheet,
  Tag,
  BadgeInfo,
  BadgePercent,
  BarChart3,
  PieChart,
  UserRound,
  Search,
  Pencil, Trash2,
  Building2,
  Check,
  GripVertical,
  Pin,
  X,
  Wallet,
  CalendarClock,
  Flame,
  GraduationCap,
  PhoneCall,
  BriefcaseBusiness,
  Headset,
  Settings,
} from 'lucide-react'

import { CourseExcelUpload } from '../components/CourseExcelUpload'
import { CourseExcelExport } from '../components/CourseExcelExport'
import { useCourseCalculations } from '../lib/useCourseCalculations'
import { useAuth } from '../auth/useAuth'
import { useSocket } from '../realtime/socketContext'
import { BRANCH_ADMIN_CONNECTION_READY_EVENT, BRANCH_ADMIN_DASHBOARD_EVENTS } from '../realtime/dashboardEvents'
import { clearPersistedSuperAdminEmbeddedView } from '../lib/superAdminEmbeddedView'
import { Button } from '../components/Button'
import { BranchAdminAttendanceFlow } from '../components/BranchAdminAttendanceFlow'
import { UploadProgressIndicator } from '../components/UploadProgressIndicator'
import { request, setImpersonateBranchId, setImpersonateSalesAdminId } from '../services/apiClient'
import { logoutBranchAdminAttendance, logoutBranchAdminWebsite } from '../services/attendanceService'
import { shareInFlightRequest } from '../lib/inFlightRequests'
import { getNotifications, unwrapNotifications } from '../services/notificationService'
import { getCurrentBranchProfile } from '../services/branchService'
import BranchExamResultsPage from './BranchExamResultsPage'
import BranchSalesCrmPage from './BranchSalesCrmPage'
import BranchAdmissionsHub from './BranchAdmissionsHub'
import { LeadManagementPage } from './LeadManagementPage'
import { SalesAdminDashboardPage } from './SalesAdminDashboardPage'
import { SalesCrmReportPage } from './SalesCrmReportPage'
import { FacultySkillsUpgradePage } from './FacultySkillsUpgradePage'
import AcademicTestPage from './AcademicTestPage'
import { listBranchFaculty } from '../services/branchFacultyService'
import { getBranchStudentLedger } from '../services/branchLedgerService'
import {
  clearBranchCourseListCache,
  assignFacultyToBranchCourse,
  createBranchCourse,
  deleteBranchCourse,
  getBranchCourse,
  listAllBranchCourses,
  updateBranchCourse,
} from '../services/branchCourseService'
import { listBranchBatches } from '../services/branchBatchService'
import {
  listBranchInstallmentTemplates,
  subscribeBranchInstallmentTemplateChanges,
} from '../services/branchInstallmentTemplateService'
import {
  mergeBranchCoursesWithSnapshot,
  saveBranchCourseSnapshot,
  subscribeBranchCourseSnapshot,
} from '../lib/branchCourseSnapshot'
import { FACULTY_RECORD_SYNC_EVENT } from '../data/facultyRecords'
import {
  acceptCourseEditRequest,
  rejectCourseEditRequest,
  listCourseEditRequests,
} from '../services/courseEditRequestService'
import {
  loadBranchStudents,
  refreshBranchStudents,
  saveBranchStudent,
  previewBranchStudentFeePlan,
  deleteBranchStudent as removeBranchStudent,
  BRANCH_STUDENTS_KEY,
  getNextStudentId,
} from '../lib/branchStudentStore'
import {
  FACULTY_TODAY_WORK_SYNC_EVENT,
  FACULTY_TODAY_WORK_SYNC_KEY,
  listFacultyTodayWorkEntries,
} from '../lib/facultyTodayWorkStore'
import {
  buildFacultyTodayWorkProgressSummary,
  isFacultyWorkEntryForStudent,
  normalizeWorkStudentId,
} from '../lib/facultyProgress'
import { BranchFacultyPage } from './BranchFacultyPage'
import { BranchStudentAttendance } from '../components/BranchStudentAttendance'
import { getBranchDashboardWidgets, saveBranchDashboardWidgets } from '../services/branchDashboardWidgetService'
import { BranchBatchManagementSection } from './BranchBatchManagementSection'
import { BranchAttendanceReportModal } from '../components/BranchAttendanceReportModal'
import { PaginationBar, getPageNumberWindow } from '../components/PaginationBar'
import { InstituteLeavePage } from './InstituteLeavePage'
import { FacultyEditRequestsView, ProgressNotificationsView } from '../components/BranchManagementViews'
import { BranchInstallmentTemplatesPage } from './BranchInstallmentTemplatesPage'
import { BranchDiscontinuationManagementPage } from './BranchDiscontinuationManagementPage'
import { BranchSalesAdminLeaveRequestsPage } from './BranchSalesAdminLeaveRequestsPage'
import { Student360Page } from './Student360Page'
import { getBranchStudentReportCompletionSummaries } from '../services/branchStudentReportSummaryService'
import { calculateBatchCourseEndDate, getBatchAvailability } from '../lib/batchAllocation'
import { StudentCalendarPage } from './StudentCalendarPage'
import CompletedStudentsPage from './CompletedStudentsPage'
import { BranchMonthlyReportModal } from '../components/BranchMonthlyReportModal'
import { BranchReportsAnalyticsPage } from './BranchReportsAnalyticsPage'
import BranchCalendarPage from './BranchCalendarPage'
import { HelpdeskSupportPanel } from '../components/HelpdeskSupportPanel'
import { AccountSettingsPanel } from '../components/AccountSettingsPanel'
import RecordPayment from '../components/payments/RecordPayment'
import { buildModernPaymentReceiptHtml } from '../components/payments/RecordPayment'
import { hasSalesCollectedAmount } from '../components/payments/receiptPaymentSource'
import '../components/payments/RecordPayment.css'
import '../styles/SalesAdminDashboardPage.css'
import '../styles/BranchSalesAdminLeaveRequestsPage.css'
import {
  groupByDate,
  doesBranchNotificationBelongToBranch,
  isProgressGeneratedCourseModuleNotification,
  normalizeBranchNotification,
} from '../data/branchNotificationsData'
import { loadNotifications, saveNotifications } from '../lib/notificationStore'
import { loadBranchPaymentHistoryEntries } from '../lib/branchPaymentHistoryStore'
import { enrichStudentsWithFacultyReferences, getMatchingStudents } from '../lib/facultyFlow'

import '../styles/SuperAdminDashboardPage.css'
import '../styles/BranchDashboardPage.css'

// Several dashboard lifecycle signals can arrive together (initial mount,
// React StrictMode replay, focus, visibility and section changes). Keep a
// short recent-result window in addition to the in-flight lock so those
// signals cannot issue the same live request repeatedly.
// Initial mount, focus/visibility events and auth/profile hydration can all
// arrive within a few seconds. Keep one shared result window so a slow API
// response is not followed by a duplicate request before the dashboard has
// finished settling.
const BRANCH_LIVE_REFRESH_DEDUPE_MS = 5000
const recentBranchDashboardRequests = new Map()

function shareRecentBranchDashboardRequest(key, loader, ttl = BRANCH_LIVE_REFRESH_DEDUPE_MS) {
  const normalizedKey = String(key || '').trim()
  const now = Date.now()
  const existing = normalizedKey ? recentBranchDashboardRequests.get(normalizedKey) : null
  if (existing && existing.expiresAt > now) return existing.promise

  const promise = Promise.resolve().then(loader)
  if (normalizedKey) {
    recentBranchDashboardRequests.set(normalizedKey, {
      promise,
      expiresAt: now + ttl,
    })
    promise.catch(() => {
      const current = recentBranchDashboardRequests.get(normalizedKey)
      if (current?.promise === promise) recentBranchDashboardRequests.delete(normalizedKey)
    })
  }
  return promise
}

function BranchDashboardMiniListSkeleton({ label = 'Loading dashboard records', rows = 4 }) {
  return <div className="branch-dashboard-mini-list-skeleton" role="status" aria-label={label}>
    {Array.from({ length: rows }, (_, index) => <div className="branch-dashboard-mini-skeleton-row" key={index}>
      <span className="branch-dashboard-mini-skeleton-avatar" />
      <div className="branch-dashboard-mini-skeleton-copy"><i /><i /></div>
      <div className="branch-dashboard-mini-skeleton-meta"><i /><i /></div>
    </div>)}
  </div>
}

function BranchDashboardFeeStatusSkeleton() {
  return <div className="branch-dashboard-fee-skeleton" role="status" aria-label="Loading fee status">
    <span className="branch-dashboard-fee-skeleton-donut" />
    <div>{[1, 2, 3, 4].map((item) => <span className="branch-dashboard-fee-skeleton-row" key={item}><i /><b /></span>)}</div>
  </div>
}
function FeeStatusDonut({ values = [] }) {
  const segments = values.map(([label, value, tone]) => ({ label, value: Math.max(Number(value) || 0, 0), tone }))
  const total = segments.reduce((sum, item) => sum + item.value, 0)
  let cursor = 0
  const stops = segments.map((item) => {
    const start = total ? (cursor / total) * 100 : 0
    cursor += item.value
    const end = total ? (cursor / total) * 100 : 0
    const color = item.tone === 'is-collected' ? '#16a34a' : item.tone === 'is-pending' ? '#f59e0b' : item.tone === 'is-overdue' ? '#ef4444' : '#2563eb'
    return `${color} ${start}% ${end}%`
  })
  return <div className="dashboard-fee-donut-layout"><div className="dashboard-fee-donut" style={{ background: total ? `conic-gradient(${stops.join(', ')})` : '#e5e7eb' }}><div className="dashboard-fee-donut-center"><strong>{formatBranchRupees(segments.find((item) => item.tone === 'is-target')?.value || total)}</strong><span>Target</span></div></div><div className="dashboard-fee-donut-legend">{segments.map((item) => <div className="dashboard-fee-donut-legend-row" key={item.label}><span><i className={item.tone} />{item.label}</span><b>{formatBranchRupees(item.value)}</b></div>)}</div></div>
}

function BranchCourseFilterSelect({ value, options, onChange, ariaLabel, width = 150 }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)
  const selectedOption = options.find((option) => String(option.value) === String(value)) || options[0]

  useEffect(() => {
    if (!isOpen) return undefined
    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [isOpen])

  return (
    <div ref={containerRef} className={`super-admin-branch-filter branch-course-custom-filter ${isOpen ? 'is-open' : ''}`.trim()} style={{ width: `${width}px` }}>
      <button
        type="button"
        className="super-admin-branch-filter-trigger"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
      >
        <span>{selectedOption?.label || 'Select'}</span>
        <ChevronDown size={15} strokeWidth={2.2} aria-hidden="true" />
      </button>
      {isOpen ? (
        <div className="super-admin-branch-filter-menu" role="listbox" aria-label={ariaLabel}>
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={String(option.value) === String(value)}
              className={`super-admin-branch-filter-option ${String(option.value) === String(value) ? 'is-selected' : ''}`.trim()}
              onClick={() => {
                onChange(option.value)
                setIsOpen(false)
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

// Notifications are supplementary to the dashboard. They must never keep the
// whole section in a skeleton state when the notifications API is unavailable.
const BRANCH_NOTIFICATIONS_TIMEOUT_MS = 5000
const EMPTY_COMPLETED_STUDENTS = Object.freeze([])

function BranchProfileSkeleton() {
  return <div className="branch-profile-skeleton" role="status" aria-label="Loading profile"><div className="branch-profile-skeleton-identity"><span className="branch-profile-skeleton-avatar" /><span><i /><i /><i /></span></div><div className="branch-profile-skeleton-heading" /><div className="branch-profile-skeleton-card"><i /><i /><i /><i /></div><div className="branch-profile-skeleton-heading short" /><div className="branch-profile-skeleton-card security"><i /><i /></div></div>
}

function BranchStudentCourseFilter({ value, options, onChange, ariaLabel, width = 170 }) {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)
  const selectedOption = options.find((option) => String(option.value) === String(value))

  useEffect(() => {
    if (value === 'all') setQuery('')
    else if (selectedOption?.label && !isOpen) setQuery(selectedOption.label)
  }, [isOpen, selectedOption?.label, value])

  useEffect(() => {
    if (!isOpen) return undefined
    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [isOpen])

  const normalizedQuery = query.trim().toLowerCase()
  const visibleOptions = options.filter((option) => {
    if (!normalizedQuery) return true
    return `${option.label} ${option.value}`.toLowerCase().includes(normalizedQuery)
  })

  return (
    <div ref={containerRef} className="branch-student-course-filter" style={{ width: `${width}px` }}>
      <input
        type="search"
        value={query}
        placeholder="All courses"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        autoComplete="off"
        onFocus={() => setIsOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value)
          setIsOpen(true)
          if (!event.target.value.trim()) onChange('all')
        }}
      />
      <ChevronDown className={`branch-student-course-filter-icon ${isOpen ? 'is-open' : ''}`.trim()} size={15} strokeWidth={2.2} aria-hidden="true" />
      {isOpen ? (
        <div className="branch-student-course-filter-menu" role="listbox" aria-label={ariaLabel}>
          {visibleOptions.length ? visibleOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={String(option.value) === String(value)}
              className={String(option.value) === String(value) ? 'is-selected' : ''}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange(option.value)
                setQuery(option.value === 'all' ? '' : option.label)
                setIsOpen(false)
              }}
            >
              {option.label}
            </button>
          )) : <span className="branch-student-course-filter-empty">No courses found</span>}
        </div>
      ) : null}
    </div>
  )
}

const BRANCH_STUDENTS_PER_PAGE = 5
const STUDENT_ID_PREFIX = 'STU-'

function isAcademicTestProgressComplete(progress = null) {
  if (!progress || typeof progress !== 'object') return false
  const totalTests = Number(progress.totalEvaluations ?? progress.totalTests)
  const completedTests = Number(progress.completedEvaluations ?? progress.completedTests)
  const pendingTests = Number(progress.pendingEvaluations ?? progress.pendingTests)
  const totalProjects = Number(progress.totalProjects)
  const completedProjects = Number(progress.completedProjects)
  const pendingProjects = Number(progress.pendingProjects)
  const projectsComplete = totalProjects > 0
    ? Number.isFinite(completedProjects) && completedProjects >= totalProjects
      && Number.isFinite(pendingProjects) && pendingProjects === 0
    : true
  return Number.isFinite(totalTests) && totalTests > 0
    && Number.isFinite(completedTests) && completedTests >= totalTests
    && Number.isFinite(pendingTests) && pendingTests === 0
    && projectsComplete
}

function getAcademicProgressIndex(response = null) {
  const payload = response?.data || response || {}
  const sourceEvaluations = Array.isArray(payload.evaluations)
    ? payload.evaluations
    : Array.isArray(payload.items)
      ? payload.items
      : []
  const latestEvaluations = new Map()
  sourceEvaluations.forEach((evaluation, index) => {
    const type = String(evaluation?.type || evaluation?.testType || evaluation?.evaluationType || '').trim().toUpperCase()
    const name = String(evaluation?.name || evaluation?.title || evaluation?.testName || '').trim().toUpperCase()
    const key = `${type}:${name || evaluation?.evaluationId || evaluation?.id || index}`.toLowerCase()
    const current = latestEvaluations.get(key)
    if (!current) {
      latestEvaluations.set(key, evaluation)
      return
    }
    const currentDate = new Date(current?.updatedAt || current?.submittedAt || current?.createdAt || 0).getTime()
    const nextDate = new Date(evaluation?.updatedAt || evaluation?.submittedAt || evaluation?.createdAt || 0).getTime()
    if (nextDate >= currentDate || (!Number.isFinite(Number(current?.percentage)) && Number.isFinite(Number(evaluation?.percentage)))) {
      latestEvaluations.set(key, evaluation)
    }
  })
  const rawEvaluations = [...latestEvaluations.values()]
  const hasCombinedEvaluation = rawEvaluations.some((evaluation) => {
    const value = String(evaluation?.type || evaluation?.testType || evaluation?.evaluationType || '').trim().toUpperCase()
    return value.includes('TEST') && value.includes('PROJECT')
  })
  const evaluations = hasCombinedEvaluation
    ? rawEvaluations.filter((evaluation) => {
      const type = String(evaluation?.type || evaluation?.testType || evaluation?.evaluationType || '').trim().toUpperCase()
      const name = String(evaluation?.name || evaluation?.title || evaluation?.testName || '').trim().toUpperCase()
      const value = `${type} ${name}`
      return !(value.includes('PROJECT') && !value.includes('TEST'))
    })
    : rawEvaluations
  const allByCourse = {}
  const getEvaluationCourseKeys = (evaluation = {}) => {
    const course = evaluation?.course || evaluation?.courseDetails || {}
    return [
      evaluation?.courseId,
      evaluation?.courseName,
      course?.id,
      course?.courseId,
      course?.name,
      course?.courseName,
    ].map((value) => String(value || '').trim().toLowerCase()).filter(Boolean)
  }
  rawEvaluations.forEach((evaluation) => {
    const keys = getEvaluationCourseKeys(evaluation)
    keys.forEach((key) => {
      if (!allByCourse[key]) allByCourse[key] = []
      allByCourse[key].push(evaluation)
    })
  })
  const byCourse = {}

  evaluations.forEach((evaluation) => {
    const keys = getEvaluationCourseKeys(evaluation)
    keys.forEach((key) => {
      if (!byCourse[key]) byCourse[key] = []
      byCourse[key].push(evaluation)
    })
  })

  const buildProgress = (items = [], totalOverride = null) => {
    const isProjectEvaluation = (evaluation = {}) => {
      const value = String(evaluation?.type || evaluation?.testType || evaluation?.evaluationType || evaluation?.name || evaluation?.title || evaluation?.testName || '').trim().toUpperCase()
      return value.includes('PROJECT')
    }
    const projectEvaluations = items.filter(isProjectEvaluation)
    const completedTests = items.filter((evaluation) => {
      const status = String(evaluation?.status || '').trim().toUpperCase()
      return status === 'SUBMITTED'
        || status === 'EVALUATED'
        || Number.isFinite(Number(evaluation?.percentage))
    }).length
    const completedProjects = projectEvaluations.filter((evaluation) => {
      const status = String(evaluation?.status || evaluation?.result || '').trim().toUpperCase()
      return ['SUBMITTED', 'EVALUATED', 'GRADED', 'COMPLETED', 'PROJECT_SUBMITTED', 'PROJECT_GRADED', 'PASS', 'FAIL'].includes(status)
        || Number(evaluation?.projectPercentage) > 0
        || Number(evaluation?.projectMarks ?? evaluation?.marksObtained ?? evaluation?.marksAwarded) > 0
    }).length
    const totalTests = Math.max(
      items.length,
      completedTests,
      Number.isFinite(Number(totalOverride)) ? Number(totalOverride) : 0,
    )
    const pendingTests = Math.max(0, totalTests - completedTests)

    return {
      totalTests,
      completedTests,
      pendingTests,
      percentage: totalTests ? Math.round((completedTests / totalTests) * 100) : 0,
      totalProjects: projectEvaluations.length,
      completedProjects,
      pendingProjects: Math.max(0, projectEvaluations.length - completedProjects),
      projectsComplete: projectEvaluations.length === 0 || completedProjects >= projectEvaluations.length,
    }
  }

  return { payload, evaluations, byCourse, allByCourse, buildProgress }
}

function getCourseAcademicProgress(student = {}, courseId = '', courseName = '', fetchedByStudent = new Map()) {
  const normalizedId = String(courseId || '').trim().toLowerCase()
  const normalizedName = String(courseName || '').trim().toLowerCase()
  const byCourse = student?.academicTestProgressByCourse || {}
  const persisted = Object.entries(byCourse).find(([key]) => {
    const value = String(key || '').trim().toLowerCase()
    return (normalizedId && value === normalizedId) || (normalizedName && value === normalizedName)
  })?.[1]

  const studentKey = String(student?.studentId || student?.id || '').trim().toLowerCase()
  const index = fetchedByStudent.get(studentKey)
  let fetchedProgress = null
  if (index) {
    const items = index.byCourse[normalizedId] || index.byCourse[normalizedName] || []
    const scopedItems = items.length
      ? items
      : Array.isArray(index.evaluations) && index.evaluations.length
        ? index.evaluations
        : [...new Set(Object.values(index.byCourse).flat())]
    if (scopedItems.length) {
      const configuredTotal = Number(index.payload?.configuredTotalTests)
      const totalOverride = index.payload?.courseTotals?.[normalizedId]
        ?? index.payload?.courseTotalsByName?.[normalizedName]
        ?? (Number.isFinite(configuredTotal) ? configuredTotal : null)
      fetchedProgress = index.buildProgress(scopedItems, totalOverride)
    }
  }

  // The report-share endpoint can briefly lag behind the live student
  // enrollment snapshot (especially after a project is graded). Prefer the
  // course-scoped progress snapshot when it already confirms completion, so
  // a completed course is not shown as In Progress because of an older share.
  // Conversely, preserve a live pending-project result when a shared report
  // snapshot does not contain project fields at all.
  if (persisted
    && Number(persisted?.totalProjects) > 0
    && Number(persisted?.pendingProjects) > 0
    && !(fetchedProgress && Number(fetchedProgress?.totalProjects) > 0)) {
    return persisted
  }
  if (persisted && isAcademicTestProgressComplete(persisted) && !isAcademicTestProgressComplete(fetchedProgress)) {
    return persisted
  }
  return fetchedProgress || persisted || null
}

function isCourseCompletionComplete(student = {}, courseId = '', courseName = '', progress = 0, fetchedByStudent = new Map(), course = null) {
  const configuredTotal = Number(course?.academicTestCount)
  const academicProgress = getCourseAcademicProgress(student, courseId, courseName, fetchedByStudent)
  const reportedTotal = Number(academicProgress?.totalEvaluations ?? academicProgress?.totalTests)
  const reportedCompleted = Number(academicProgress?.completedEvaluations ?? academicProgress?.completedTests)
  const hasConfiguredAcademicCount = Number.isFinite(configuredTotal) && configuredTotal > 0
  const hasEnoughAcademicEvaluations = !hasConfiguredAcademicCount
    || (Number.isFinite(reportedTotal) && reportedTotal >= configuredTotal && Number.isFinite(reportedCompleted) && reportedCompleted >= configuredTotal)
  const hasReportedTestsComplete = Number.isFinite(reportedTotal)
    && reportedTotal > 0
    && Number.isFinite(reportedCompleted)
    && reportedCompleted >= reportedTotal
  const totalProjects = Number(academicProgress?.totalProjects)
  const completedProjects = Number(academicProgress?.completedProjects)
  const pendingProjects = Number(academicProgress?.pendingProjects)
  const hasRequiredProjects = !Number.isFinite(totalProjects) || totalProjects <= 0
    || (Number.isFinite(completedProjects) && completedProjects >= totalProjects
      && (!Number.isFinite(pendingProjects) || pendingProjects === 0))
  const hasRequiredAcademicResult = hasConfiguredAcademicCount
    ? hasEnoughAcademicEvaluations
    : hasReportedTestsComplete || isAcademicTestProgressComplete(academicProgress)
  const normalizedCourseId = String(courseId || '').trim().toLowerCase()
  const normalizedCourseName = String(courseName || '').trim().toLowerCase()
  const matchingEnrollments = (Array.isArray(student?.courseEnrollments) ? student.courseEnrollments : []).filter((entry) => {
    const entryCourseId = String(entry?.courseId || entry?.id || entry?.course?.id || '').trim().toLowerCase()
    const entryCourseName = String(entry?.courseName || entry?.name || entry?.course?.name || '').trim().toLowerCase()
    return (normalizedCourseId && entryCourseId === normalizedCourseId)
      || (normalizedCourseName && entryCourseName === normalizedCourseName)
  })
  // The backend status is calculated from the enrollment's cycle-scoped
  // course progress, academic tests, projects, and pending count. Use it as
  // the authoritative result once the displayed course progress is 100%.
  const backendCompletion = matchingEnrollments.find((entry) => (
    String(entry?.courseCompletion || entry?.courseCompletionStatus || '').trim().toUpperCase() === 'COMPLETED'
  ))
  if (Number(progress) >= 100 && backendCompletion) return true
  const activeEnrollment = matchingEnrollments.find((entry) => {
    const status = String(entry?.status || entry?.recordStatus || '').trim().toUpperCase()
    const enrollmentProgress = Number(entry?.courseProgress ?? entry?.courseCompletionPercentage ?? entry?.progress)
    return status === 'ACTIVE'
      || (!entry?.courseCompletedAt && !entry?.completedAt && Number.isFinite(enrollmentProgress) && enrollmentProgress < 100)
  })
  if (activeEnrollment) {
    const activeProgress = Number(activeEnrollment.courseProgress ?? activeEnrollment.courseCompletionPercentage ?? activeEnrollment.progress)
    if (Number.isFinite(activeProgress) && activeProgress < 100) return false
  }
  return Number(progress) >= 100
    && hasRequiredAcademicResult
    && hasRequiredProjects
}

function isCompletedStudentReportRecord(student = {}) {
  const importMarker = [
    student?.isCompletedStudentImport,
    student?.completedStudentImport,
    student?.isHistoricalStudent,
    student?.historicalImport,
  ].some((value) => value === true || String(value || '').trim().toLowerCase() === 'true')

  const sourceMarker = [
    student?.source,
    student?.sourceType,
    student?.recordType,
    student?.importSource,
    student?.lifecycleSource,
  ].some((value) => String(value || '').trim().toUpperCase().replace(/[\s-]+/g, '_')
    .includes('COMPLETED_STUDENT'))

  const reportFieldMarker = [
    student?.databaseSource,
    student?.courseStartingDate,
    student?.courseEndingDate,
    student?.certificationStatus,
    student?.certificateIssuedDate,
    student?.academicProject,
    student?.placement,
  ].some((value) => value !== undefined && value !== null && String(value).trim() !== '')
  const importedLifecycleValues = [
    student.importedLifecycleStatus,
    ...(Array.isArray(student.courseEnrollments) ? student.courseEnrollments.map((entry) => entry?.importedLifecycleStatus) : []),
  ]
  const importedLifecycleMarker = importedLifecycleValues.some((value) => ['COMPLETED', 'DISCONTINUED'].includes(String(value || '').trim().toUpperCase()))

  if (importMarker || sourceMarker || reportFieldMarker) return true

  const lifecycleValues = [
    student?.lifecycleStatus,
    student?.studentLifecycleStatus,
    student?.recordStatus,
    student?.studentStatus,
    student?.currentStatus,
    student?.status,
  ].map((value) => String(value || '').trim().toUpperCase().replace(/[\s-]+/g, '_'))
  const hasCompletedLifecycleStatus = lifecycleValues.some((value) => (
    value.includes('COMPLETED') && !value.includes('NOT_COMPLETED')
  ))
  const hasDiscontinuedLifecycleStatus = lifecycleValues.some((value) => value === 'DISCONTINUED')
  const hasCompletedDate = Boolean(student?.courseCompletedAt || student?.completedAt)
  const isDiscontinued = Boolean(
    student?.isDiscontinued
      || String(student?.discontinuationStatus || '').trim().toUpperCase() === 'APPROVED'
      || hasDiscontinuedLifecycleStatus,
  )
  const enrollments = Array.isArray(student?.courseEnrollments) ? student.courseEnrollments : []
  const hasActiveEnrollment = enrollments.some((entry) => {
    const status = String(entry?.status || entry?.recordStatus || '').trim().toUpperCase()
    return status === 'ACTIVE' && !entry?.courseCompletedAt && !entry?.completedAt
  })
  const hasVisibleEnrollment = enrollments.some((entry) => {
    const status = String(entry?.status || entry?.recordStatus || entry?.studentStatus || '').trim().toUpperCase()
    const completionStatus = String(entry?.courseCompletion || entry?.courseCompletionStatus || '').trim().toUpperCase()
    // courseCompletedAt can be stale or set before academic completion.
    // Keep the enrollment in Students until the authoritative academic
    // completion status is COMPLETED.
    return !['COMPLETED', 'DISCONTINUED'].includes(status)
      && completionStatus !== 'COMPLETED'
  })

  if (enrollments.length) return !hasVisibleEnrollment

  const hasOperationalData = [
    student?.finalFee,
    student?.courseAmount,
    student?.totalAmount,
    student?.afterDiscount,
    student?.paidAmount,
    student?.totalPaid,
    student?.amountPaid,
    student?.courseProgress,
    student?.courseCompletionPercentage,
    student?.progress,
    student?.admissionDate,
    student?.courseStartDate,
    student?.courseEndDate,
    student?.batchId,
    student?.batchName,
    student?.facultyId,
    student?.facultyName,
  ].some((value) => value !== undefined && value !== null && String(value).trim() !== '')
    || (Array.isArray(student?.installmentSchedule) && student.installmentSchedule.length > 0)

  // A report row can arrive with only the student/course identity populated.
  // It is not an active student row and must not affect the Students count.
  if (!hasOperationalData) return true

  // Imported report rows are historical completed records. Keep a student
  // with an active enrollment visible if it also has an older completed course.
  return isDiscontinued || (hasCompletedDate && !hasActiveEnrollment) || hasCompletedLifecycleStatus
}

function isBatchFreezeActiveForStudent(student = {}, batchGroups = []) {
  const studentBatchKeys = new Set([
    student?.batchId,
    student?.batchEntryId,
    student?.batchName,
    ...(Array.isArray(student?.courseEnrollments) ? student.courseEnrollments.flatMap((entry) => [entry?.batchId, entry?.batchName]) : []),
  ].map((value) => String(value || '').trim().toLowerCase()).filter(Boolean))
  if (!studentBatchKeys.size) return false
  const batches = (Array.isArray(batchGroups) ? batchGroups : []).flatMap((group) => Array.isArray(group?.batches) && group.batches.length ? group.batches : [group])
  return batches.some((batch) => {
    const batchKeys = [batch?.id, batch?.batchId, batch?.batchName].map((value) => String(value || '').trim().toLowerCase()).filter(Boolean)
    if (!batchKeys.some((key) => studentBatchKeys.has(key))) return false
    return String(batch?.currentCycleStatus || '').trim().toUpperCase() === 'COMPLETED'
      && batch?.freezeUntil
      && new Date(batch.freezeUntil).getTime() > Date.now()
  })
}

function getBranchEntityPrefix(branchCode, entityPrefix) {
  const compact = String(branchCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
  const branchPrefix = compact.replace(/\d{3}$/, '')
  return branchPrefix ? `${branchPrefix.startsWith('CIS') ? branchPrefix : `CIS${branchPrefix}`}${entityPrefix}` : `${entityPrefix}-`
}

function getAllowedCourseModes(courseMode) {
  const mode = String(courseMode || '').trim().toUpperCase()
  return mode === 'HYBRID' ? ['ONLINE', 'OFFLINE'] : mode === 'ONLINE' || mode === 'OFFLINE' ? [mode] : []
}
const STUDENT_FORM_STEP_ONE_FIELDS = [
  'studentIdSuffix',
  'studentName',
  'parentName',
  'emailAddress',
  'linkedInUrl',
  'mobileNumber',
  'parentSpouseNumber',
  'country',
  'state',
  'city',
  'address',
  'qualification',
]
const STUDENT_FORM_STEP_TWO_FIELDS = [
  'currentStatus',
  'educationLevel',
  'educationStatus',
  'passedOutYear',
  'passedOutYearCustom',
  'customCurrentStatus',
  'purpose',
  'customPurpose',
  'designation',
  'companyName',
  'source',
  'sourceOther',
  'remarks',
  'admissionDate',
]
const STUDENT_FORM_STEP_THREE_FIELDS = [
  'courseId',
  'batchId',
  'batchTiming',
  'classSchedule',
  'courseStartDate',
  'courseAmount',
  'courseMode',
  'paymentPlanId',
]
const STUDENT_FORM_STEP_FIELDS = {
  1: STUDENT_FORM_STEP_ONE_FIELDS,
  2: STUDENT_FORM_STEP_TWO_FIELDS,
  3: STUDENT_FORM_STEP_THREE_FIELDS,
}

const DISCOUNT_TYPES = [
  { value: 'FIXED', label: 'Fixed Amount' },
  { value: 'PERCENTAGE', label: 'Percentage' },
]

function calculateStudentDiscount(totalAmount, discountType = 'FIXED', discountValue = '') {
  const total = Number(String(totalAmount ?? 0).replace(/,/g, ''))
  const rawValue = String(discountValue ?? '').trim()
  const value = rawValue === '' ? 0 : Number(rawValue)
  if (!Number.isFinite(total) || total < 0 || !Number.isFinite(value) || value < 0) {
    return { totalCourseAmount: Math.max(total || 0, 0), discountAmount: 0, finalCourseAmount: Math.max(total || 0, 0), error: 'Discount must be zero or greater.' }
  }
  const normalizedType = String(discountType || 'FIXED').toUpperCase() === 'PERCENTAGE' ? 'PERCENTAGE' : 'FIXED'
  if (normalizedType === 'PERCENTAGE' && value > 100) {
    return { totalCourseAmount: total, discountAmount: 0, finalCourseAmount: total, error: 'Percentage discount must be between 0 and 100.' }
  }
  if (normalizedType === 'FIXED' && value > total) {
    return { totalCourseAmount: total, discountAmount: 0, finalCourseAmount: total, error: 'Fixed discount cannot exceed the course amount.' }
  }
  const discountAmount = normalizedType === 'PERCENTAGE' ? (total * value) / 100 : value
  return {
    totalCourseAmount: total,
    discountAmount: Math.round(discountAmount * 100) / 100,
    finalCourseAmount: Math.max(Math.round((total - discountAmount) * 100) / 100, 0),
    error: '',
  }
}

function getStudentDiscountSummary(source = {}, fallbackAmount = 0) {
  const total = source.totalCourseAmount ?? source.courseAmount ?? fallbackAmount
  return calculateStudentDiscount(total, source.discountType, source.discountValue)
}

function getAllocatedStudentDiscount(courseId, draft, courseIds, arrangementType, commonDiscount, fallbackAmount = 0) {
  const ids = Array.isArray(courseIds) ? courseIds : []
  const useCommonDiscount = ids.length > 1 && ['PARALLEL', 'SEQUENTIAL'].includes(String(arrangementType || '').toUpperCase())
  if (!useCommonDiscount) return { ...getStudentDiscountSummary(draft, fallbackAmount), discountType: draft?.discountType || 'FIXED', discountValue: draft?.discountValue ?? '0' }

  const type = String(commonDiscount?.type || 'FIXED').toUpperCase() === 'PERCENTAGE' ? 'PERCENTAGE' : 'FIXED'
  const value = Number(String(commonDiscount?.value ?? '').trim()) || 0
  const index = ids.findIndex((id) => String(id) === String(courseId))
  let share = ids.length ? value / ids.length : 0
  if (type === 'FIXED') {
    // Allocate to cents and put any rounding remainder on the final course so
    // the per-course shares always add back to the exact common discount.
    const totalCents = Math.round(value * 100)
    const baseCents = Math.floor(totalCents / Math.max(ids.length, 1))
    share = (baseCents + (index === ids.length - 1 ? totalCents - baseCents * ids.length : 0)) / 100
  }
  return { ...getStudentDiscountSummary({ ...draft, discountType: type, discountValue: String(share) }, fallbackAmount), discountType: type, discountValue: String(share) }
}

const CURRENT_YEAR = new Date().getFullYear()
const PASSED_OUT_YEARS = Array.from({ length: 31 }, (_, i) => String(CURRENT_YEAR - i))

function getTodayValue() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getLocalDateValue(value) {
  if (!value) return ''

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDaysToDateString(value, days = 0) {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return ''

  const next = new Date(date)
  next.setDate(next.getDate() + Number(days || 0))

  const year = next.getFullYear()
  const month = String(next.getMonth() + 1).padStart(2, '0')
  const day = String(next.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addMonthsToDateString(value, months = 0) {
  const source = new Date(`${value}T00:00:00`)
  if (Number.isNaN(source.getTime())) return ''

  const next = new Date(source)
  next.setDate(1)
  next.setMonth(next.getMonth() + Number(months || 0))
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()
  next.setDate(Math.min(source.getDate(), lastDay))
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`
}

function buildInstallmentDueDatesUntil(count = 0, startDate = getTodayValue(), deadline = '') {
  const dates = buildInstallmentDueDates(count, startDate)
  const safeDeadline = String(deadline || '').trim()
  if (!safeDeadline) return dates
  return dates.map((date) => date && date > safeDeadline ? safeDeadline : date)
}

function buildInstallmentDueDates(count = 0, startDate = getTodayValue(), intervalDays = 30) {
  const safeCount = Math.max(0, Number(count) || 0)
  if (!safeCount) return []

  const source = new Date(`${startDate}T00:00:00`)
  if (Number.isNaN(source.getTime())) return []

  return Array.from({ length: safeCount }, (_, index) => {
    const next = new Date(source)
    next.setDate(1)
    next.setMonth(source.getMonth() + index)
    const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()
    next.setDate(Math.min(source.getDate(), lastDay))
    return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`
  })
}

function formatStudentBatchTiming(batch = {}) {
  const directTiming = String(batch?.batchTiming || '').trim()
  if (directTiming) return directTiming

  const startTime = String(batch?.startTime || '').trim()
  const endTime = String(batch?.endTime || '').trim()
  const startPeriod = String(batch?.startPeriod || '').trim().toUpperCase()
  const endPeriod = String(batch?.endPeriod || '').trim().toUpperCase()

  const buildClock = (time, period) => {
    if (!time) return ''
    const text = String(time).trim()
    if (/AM|PM/i.test(text)) return text
    return period ? `${text} ${period}` : text
  }

  const formattedStart = buildClock(startTime, startPeriod)
  const formattedEnd = buildClock(endTime, endPeriod)

  if (formattedStart && formattedEnd) return `${formattedStart} - ${formattedEnd}`
  if (formattedStart) return formattedStart
  if (formattedEnd) return formattedEnd
  return ''
}

function formatStudentBatchLabel(batch = {}) {
  const name = String(batch?.batchName || batch?.batchId || '').trim()
  const id = String(batch?.batchId || '').trim()
  const timing = String(batch?.batchTiming || '').trim()

  if (name && timing) return `${name} • ${timing}`
  if (name && id) return `${name} • ${id}`
  return name || id || timing || 'Batch'
}

function resolveStudentBatchDisplay(student = {}, batchGroups = []) {
  const batchId = String(student?.batchId || student?.batchEntryId || '').trim()
  const batchName = String(student?.batchName || student?.batch || '').trim()
  const batchTiming = String(student?.batchTiming || student?.batchTime || '').trim()
  const courseId = String(student?.courseId || student?.course?.id || '').trim()
  const normalizedBatchTiming = batchTiming.toLowerCase()

  const groups = Array.isArray(batchGroups) ? batchGroups : []
  let matchedBatch = null

  for (const group of groups) {
    const groupCourseId = String(group?.courseId || group?.branchCourseId || '').trim()
    if (courseId && groupCourseId && groupCourseId !== courseId) continue

    matchedBatch = (Array.isArray(group?.batches) ? group.batches : []).find((batch) => {
      const candidateBatchId = String(batch?.batchId || batch?.id || '').trim()
      const candidateBatchName = String(batch?.batchName || '').trim()
      const candidateBatchTiming = String(formatStudentBatchTiming(batch) || batch?.batchTiming || '').trim()
      return (
        (batchId && candidateBatchId && candidateBatchId === batchId) ||
        (batchName && candidateBatchName && candidateBatchName === batchName) ||
        (normalizedBatchTiming && candidateBatchTiming && candidateBatchTiming.toLowerCase() === normalizedBatchTiming)
      )
    }) || null

    if (matchedBatch) {
      break
    }
  }

  const resolvedBatchTiming = batchTiming || (matchedBatch ? formatStudentBatchTiming(matchedBatch) : '')

  return {
    batchId: batchId || String(matchedBatch?.batchId || matchedBatch?.id || '').trim(),
    batchName: batchName || String(matchedBatch?.batchName || matchedBatch?.batchId || '').trim() || batchId,
    batchTiming: resolvedBatchTiming,
  }
}

function normalizeSeatKey(value = '') {
  return String(value || '').trim().toLowerCase()
}

function getStudentSeatKeys(student = {}) {
  return [...new Set([
    student?.id,
    student?._id,
    student?.recordId,
    student?._recordId,
    student?.studentId,
    student?.originalStudentId,
    student?._originalStudentId,
  ]
    .map(normalizeSeatKey)
    .filter(Boolean))]
}

function getBatchStudentIdentityKey(student = {}) {
  const fallbackKey = [
    student?.courseId,
    student?.batchGroupId,
    student?.batchId,
    student?.batchEntryId,
    student?.batchName,
    student?.facultyId,
    student?.admissionDate,
    student?.studentName,
    student?.mobileNumber,
  ]
    .map((value) => String(value || '').trim().toLowerCase())
    .filter(Boolean)
    .join('|')

  return (
    normalizeSeatKey(
      student?.studentId ||
      student?.id ||
      student?._id ||
      student?.recordId ||
      student?._recordId ||
      student?.originalStudentId ||
      student?._originalStudentId ||
      fallbackKey,
    ) || fallbackKey
  )
}

function getCurrentCycleBatchStudents(students = [], batch = {}) {
  const currentCycleId = normalizeSeatKey(batch?.currentCycleId || batch?.activeCycleId)
  if (!currentCycleId) return Array.isArray(students) ? students : []

  const courseId = normalizeSeatKey(batch?.courseId || batch?.branchCourseId)
  return (Array.isArray(students) ? students : []).filter((student) => (
    Array.isArray(student?.courseEnrollments) && student.courseEnrollments.some((enrollment) => (
      normalizeSeatKey(enrollment?.batchCycleId) === currentCycleId &&
      String(enrollment?.status || '').toUpperCase() === 'ACTIVE' &&
      (!courseId || normalizeSeatKey(enrollment?.courseId) === courseId)
    ))
  ))
}

function getBatchSeatSummary(batch = {}, students = [], excludedStudentKeys = []) {
  const matchingStudents = getCurrentCycleBatchStudents(getMatchingStudents(students, {
    facultyId: batch?.facultyId || '',
    facultyName: batch?.facultyName || '',
    courseId: batch?.courseId || '',
    courseName: batch?.courseName || '',
    batchGroupId: batch?.batchGroupId || '',
    batchId: batch?.batchId || '',
    batchName: batch?.batchName || '',
    batchTiming: batch?.batchTiming || '',
  }), batch)

  const excludedKeys = new Set((Array.isArray(excludedStudentKeys) ? excludedStudentKeys : [])
    .map(normalizeSeatKey)
    .filter(Boolean))

  const uniqueStudents = new Set()

  matchingStudents.forEach((student) => {
    const studentKey = getBatchStudentIdentityKey(student)
    if (!studentKey || excludedKeys.has(studentKey)) return
    uniqueStudents.add(studentKey)
  })

  const totalSeats = Math.max(Number(batch?.totalSeats || 0) || 0, 0)
  const usedSeats = Object.prototype.hasOwnProperty.call(batch, 'activeStudentCount')
    ? Math.max(Number(batch.activeStudentCount || 0), 0)
    : uniqueStudents.size
  const availableSeats = Math.max(totalSeats - usedSeats, 0)

  return {
    totalSeats,
    usedSeats,
    availableSeats,
    isFull: availableSeats <= 0,
  }
}

function createInitialStudentForm(branchId) {
  const nextStudentId = getNextStudentId(branchId)
  return {
    studentId: nextStudentId,
    studentIdSuffix: nextStudentId.replace(/^STU-/i, ''),
    originalStudentId: '',
    recordId: '',
    studentName: '',
    parentName: '',
    emailAddress: '',
    linkedInUrl: '',
    mobileNumber: '',
    parentSpouseNumber: '',
    countryCode: 'IN',
    country: 'India',
    stateCode: 'TN',
    state: 'Tamil Nadu',
    city: '',
    address: '',
    qualification: '',
    passedOutYear: '',
    passedOutYearCustom: '',
    educationLevel: '',
    educationStatus: '',
    currentStatus: '',
    customCurrentStatus: '',
    purpose: '',
    customPurpose: '',
    designation: '',
    companyName: '',
    source: '',
    sourceOther: '',
    remarks: '',
    admissionDate: getTodayValue(),
    courseId: '',
    courseName: '',
    batchGroupId: '',
    batchId: '',
    batchName: '',
    batchTiming: '',
    batchSelectionKey: '',
    classSchedule: '',
    courseStartDate: getTodayValue(),
    facultyId: '',
    facultyName: '',
    facultyEmail: '',
    facultyPhone: '',
    courseAmount: '',
    studentDiscountAmount: '',
    discountType: 'FIXED',
    discountValue: '',
    discountAmount: '0',
    finalCourseAmount: '',
    courseMode: '',
    paymentPlanId: '',
    paymentPlan: '',
    paymentMode: '',
    installmentSchedule: [],
    feeScheduleMode: 'BEFORE_70_PERCENT',
    feeFirstPaymentDate: '',
    fee70ProgressDate: '',
    fee70TargetHours: '',
    feePaymentDeadline: '',
    feeComplianceStatus: 'PENDING',
    courseProgress: 0,
    progress: 0,
  }
}

function applyAdmissionLeadToStudentForm(baseForm, lead) {
  if (!lead) return baseForm
  const leadCourseId = String(lead.courseId || '').trim()
  return {
    ...baseForm,
    studentName: lead.studentName || '',
    mobileNumber: lead.phoneNumber || '',
    parentSpouseNumber: lead.alternativeNumber || '',
    emailAddress: lead.email || '',
    qualification: lead.qualification || '',
    city: lead.location || '',
    courseId: leadCourseId,
    courseName: lead.course?.name || lead.courseName || '',
    courseMode: /ONLINE/i.test(lead.courseMode || lead.trainingMode || '') ? 'Online' : /OFFLINE/i.test(lead.courseMode || lead.trainingMode || '') ? 'Offline' : '',
    classSchedule: /WEEKEND/i.test(lead.classSchedule || '') ? 'Weekend' : /WEEKDAY/i.test(lead.classSchedule || '') ? 'Weekday' : '',
    source: lead.leadSource || '',
    remarks: '',
    admissionDate: getTodayValue(),
    courseStartDate: getTodayValue(),
  }
}

function buildStudentFormFromRecord(student = {}) {
  const storedStudentId = String(student.studentId || '').trim()
  const studentIdSuffixMatch = storedStudentId.match(/(\d+)$/)

  return {
    studentId: storedStudentId,
    studentIdSuffix: studentIdSuffixMatch?.[1] || storedStudentId.replace(/^STU-/i, ''),
    originalStudentId: storedStudentId,
    recordId: String(student.id || student._id || student.recordId || '').trim(),
    studentName: student.studentName || '',
    parentName: student.parentName || '',
    emailAddress: student.emailAddress || '',
    linkedInUrl: student.linkedInUrl || '',
    mobileNumber: student.mobileNumber || '',
    parentSpouseNumber: student.parentSpouseNumber || '',
    countryCode: student.countryCode || '',
    country: student.country || '',
    stateCode: student.stateCode || '',
    state: student.state || '',
    city: student.city || '',
    address: student.address || '',
    qualification: student.qualification || '',
    passedOutYear: student.passedOutYear
      || student.passOutYear
      || student.yearOfPassing
      || student.graduationYear
      || student.educationDetails?.yearOfPassing
      || '',
    passedOutYearCustom: student.passedOutYearCustom || '',
    educationLevel: student.educationLevel || '',
    educationStatus: student.educationStatus || '',
    currentStatus: student.currentStatus || '',
    customCurrentStatus: student.customCurrentStatus || '',
    purpose: student.purpose || '',
    customPurpose: student.customPurpose || '',
    designation: student.designation || '',
    companyName: student.companyName || '',
    source: student.source || '',
    sourceOther: student.sourceOther || '',
    remarks: student.remarks || '',
    admissionDate: student.admissionDate || '',
    courseId: student.courseId || student.course?.id || '',
    courseName: student.courseName || student.courseInterested || student.course?.name || '',
    batchGroupId: student.batchGroupId || student.batch?.batchGroupId || '',
    batchId: student.batchId || student.batch?.batchId || student.batchEntryId || '',
    batchName: student.batchName || student.batch?.batchName || student.batch || '',
    batchTiming: student.batchTiming || student.batch?.batchTiming || '',
    batchSelectionKey: '',
    classSchedule: student.classSchedule || student.schedule || student.batch?.classSchedule || student.batch?.schedule || '',
    courseStartDate: student.courseStartDate || student.courseStart || student.startDate || student.batch?.courseStartDate || student.batch?.startDate || '',
    courseEndDate: student.courseEndDate || student.courseEnd || student.endDate || student.batch?.courseEndDate || student.batch?.endDate || '',
    facultyId: student.facultyId || student.course?.facultyId || '',
    facultyName: student.facultyName || student.course?.facultyName || '',
    facultyEmail: student.facultyEmail || student.course?.facultyEmail || '',
    facultyPhone: student.facultyPhone || student.course?.facultyPhone || '',
    courseAmount: String(student.courseAmount || student.totalAmount || student.afterDiscount || '').trim(),
    studentDiscountAmount: String(student.studentDiscountAmount ?? '').trim(),
    discountType: String(student.discountType || 'FIXED').toUpperCase(),
    discountValue: String(student.discountValue ?? student.studentDiscountAmount ?? '').trim(),
    discountAmount: String(student.discountAmount ?? student.studentDiscountAmount ?? '0').trim(),
    finalCourseAmount: String(student.finalCourseAmount ?? student.afterDiscount ?? '').trim(),
    courseMode: student.courseMode || student.course?.courseMode || '',
    paymentMode: student.paymentMode || 'Installment',
    paymentPlanId: student.paymentPlanId || student.paymentPlan || '',
    paymentPlan: student.paymentPlan || '',
    installmentSchedule: Array.isArray(student.installmentSchedule)
      ? student.installmentSchedule
      : [],
    feeScheduleMode: 'BEFORE_70_PERCENT',
    feeFirstPaymentDate: student.feeFirstPaymentDate || student.admissionDate || '',
    fee70ProgressDate: student.fee70ProgressDate || '',
    fee70TargetHours: student.fee70TargetHours ?? '',
    feePaymentDeadline: student.feePaymentDeadline || student.fee70ProgressDate || '',
    feeComplianceStatus: student.feeComplianceStatus || 'PENDING',
  }
}

function getStudentEnrollmentRecords(student = {}) {
  const enrollments = Array.isArray(student.courseEnrollments) && student.courseEnrollments.length
    ? student.courseEnrollments
    : Array.isArray(student.courses) && student.courses.length
      ? student.courses
      : []
  const normalized = enrollments
    .map((enrollment) => ({
      ...enrollment,
      courseId: String(enrollment.courseId || enrollment.id || enrollment.course?.id || '').trim(),
      courseName: enrollment.courseName || enrollment.name || enrollment.course?.name || '',
    }))
    .filter((enrollment) => enrollment.courseId)

  if (normalized.length) return normalized
  const courseId = String(student.courseId || student.course?.id || '').trim()
  return courseId ? [{ ...student, courseId, courseName: student.courseName || student.course?.name || '' }] : []
}

function buildStudentCourseDraftFromEnrollment(enrollment = {}) {
  const schedule = enrollment.classSchedule || enrollment.scheduleType || enrollment.weekType || ''
  const mode = enrollment.courseMode || enrollment.mode || ''
  return {
    ...enrollment,
    courseId: String(enrollment.courseId || enrollment.id || enrollment.course?.id || '').trim(),
    courseName: enrollment.courseName || enrollment.name || enrollment.course?.name || '',
    batchGroupId: enrollment.batchGroupId || '',
    batchId: enrollment.batchId || '',
    batchName: enrollment.batchName || enrollment.batch?.batchName || '',
    batchTiming: enrollment.batchTiming || enrollment.batch?.batchTiming || '',
    classSchedule: String(schedule).toUpperCase() === 'WEEKEND' ? 'Weekend'
      : String(schedule).toUpperCase() === 'WEEKDAY' ? 'Weekday' : schedule,
    courseStartDate: enrollment.courseStartDate || enrollment.startDate || '',
    courseEndDate: enrollment.courseEndDate || enrollment.endDate || '',
    courseMode: String(mode).toUpperCase() === 'ONLINE' ? 'Online'
      : String(mode).toUpperCase() === 'OFFLINE' ? 'Offline' : mode,
    facultyId: enrollment.facultyId || '',
    facultyName: enrollment.facultyName || '',
    facultyEmail: enrollment.facultyEmail || '',
    facultyPhone: enrollment.facultyPhone || '',
    courseAmount: enrollment.courseAmount ?? enrollment.totalCourseAmount ?? enrollment.amount ?? '',
    totalCourseAmount: enrollment.totalCourseAmount ?? enrollment.courseAmount ?? enrollment.amount ?? '',
    discountType: String(enrollment.discountType || 'FIXED').toUpperCase(),
    discountValue: enrollment.discountValue ?? enrollment.discountAmount ?? '',
    discountAmount: enrollment.discountAmount ?? '',
    finalCourseAmount: enrollment.finalCourseAmount ?? enrollment.afterDiscount ?? '',
    paymentPlanId: enrollment.paymentPlanId || '',
    paymentPlan: enrollment.paymentPlan || '',
    installmentSchedule: enrollment.installmentSchedule || [],
      status: enrollment.status || '',
  }
}

function isCurrentStudentRecord(candidate = {}, form = {}) {
  const currentRecordId = String(form.recordId || '').trim().toLowerCase()
  const candidateRecordId = String(candidate.id || candidate._id || candidate.recordId || '').trim().toLowerCase()
  if (currentRecordId && candidateRecordId && currentRecordId === candidateRecordId) return true

  const originalStudentId = String(form.originalStudentId || form._originalStudentId || '').trim().toLowerCase()
  const candidateStudentId = String(candidate.studentId || '').trim().toLowerCase()
  if (!originalStudentId || !candidateStudentId || originalStudentId !== candidateStudentId) return false

  const originalEmail = String(form.emailAddress || '').trim().toLowerCase()
  const candidateEmail = String(candidate.emailAddress || candidate.email || candidate.studentEmail || '').trim().toLowerCase()
  const originalMobile = String(form.mobileNumber || '').replace(/\D/g, '')
  const candidateMobile = String(candidate.mobileNumber || candidate.phoneNumber || candidate.phone || candidate.studentPhone || '').replace(/\D/g, '')
  return Boolean(originalEmail && candidateEmail === originalEmail && originalMobile && candidateMobile === originalMobile)
}

function validateStudentForm(form, students = []) {
  const errors = {}
  const safeTrim = (value) => String(value ?? '').trim()
  const getStudentEmail = (student) => String(
    student?.emailAddress || student?.email || student?.studentEmail || '',
  ).trim().toLowerCase()
  const getStudentMobile = (student) => String(
    student?.mobileNumber || student?.phoneNumber || student?.phone || student?.studentPhone || '',
  ).replace(/\D/g, '')
  const getStudentParentNumber = (student) => String(
    student?.parentSpouseNumber || student?.parentNumber || student?.alternativeNumber || '',
  ).replace(/\D/g, '')
  const getStudentPhoneNumbers = (student) => [getStudentMobile(student), getStudentParentNumber(student)].filter(Boolean)
  const studentIdSuffixError = getStudentIdSuffixError(form, students)
  if (studentIdSuffixError) errors.studentIdSuffix = studentIdSuffixError
  if (!safeTrim(form.studentName)) errors.studentName = 'Student Name is required.'
  else if (!/^[A-Za-z][A-Za-z ]*$/.test(safeTrim(form.studentName))) errors.studentName = 'Only letters and spaces allowed.'
  if (!safeTrim(form.emailAddress)) errors.emailAddress = 'Email is required.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(safeTrim(form.emailAddress))) errors.emailAddress = 'Enter a valid email.'
  if (!safeTrim(form.mobileNumber)) errors.mobileNumber = 'Mobile Number is required.'
  else if (!/^\d{10}$/.test(safeTrim(form.mobileNumber))) errors.mobileNumber = 'Must be exactly 10 digits.'
  if (!safeTrim(form.parentSpouseNumber)) errors.parentSpouseNumber = 'Parent/Spouse Number is required.'
  else if (!/^\d{10}$/.test(safeTrim(form.parentSpouseNumber))) errors.parentSpouseNumber = 'Must be exactly 10 digits.'
  if (!form.country) errors.country = 'Country is required.'
  if (!form.state) errors.state = 'State is required.'
  if (!form.city) errors.city = 'City is required.'
  if (!safeTrim(form.address)) errors.address = 'Address is required.'
  if (!safeTrim(form.qualification)) errors.qualification = 'Qualification is required.'
  const isCollegeStudent = form.currentStatus === 'College Student'
  const isFresher = form.currentStatus === 'Fresher'
  if (isCollegeStudent && !form.educationLevel) errors.educationLevel = 'Education Level is required.'
  if (isCollegeStudent && !form.educationStatus) errors.educationStatus = 'Education Status is required.'
  if ((isFresher || (isCollegeStudent && form.educationStatus === 'Passed Out')) && !form.passedOutYear) errors.passedOutYear = 'Passed Out Year is required.'
  if (form.passedOutYear === 'Custom' && !safeTrim(form.passedOutYearCustom)) errors.passedOutYearCustom = 'Please specify the year.'
  if (!form.currentStatus) errors.currentStatus = 'Current Status is required.'
  if (form.currentStatus === 'Custom' && !safeTrim(form.customCurrentStatus)) errors.customCurrentStatus = 'Custom Current Status is required.'
  if (form.purpose === 'Custom' && !safeTrim(form.customPurpose)) errors.customPurpose = 'Custom Purpose is required.'
  if (form.currentStatus === 'Employee' && !safeTrim(form.designation)) errors.designation = 'Designation is required for employees.'
  if (form.currentStatus === 'Employee' && !safeTrim(form.companyName)) errors.companyName = 'Company Name is required for employees.'
  if (!form.source) errors.source = 'This field is required.'
  if (form.source === 'Others' && !safeTrim(form.sourceOther)) errors.sourceOther = 'Please specify.'
  if (!form.admissionDate) errors.admissionDate = 'Admission Date is required.'
  if (!form.courseId) errors.courseId = 'Course is required.'
  if (!safeTrim(form.batchId)) errors.batchId = 'Batch is required.'
  if (!safeTrim(form.batchTiming)) errors.batchTiming = 'Batch timing is required.'
  if (!safeTrim(form.classSchedule)) errors.classSchedule = 'Class Schedule is required.'
  if (!safeTrim(form.courseStartDate)) errors.courseStartDate = 'Course Start Date is required.'
  if (!safeTrim(form.courseAmount)) errors.courseAmount = 'Course amount is required.'
  if (safeTrim(form.studentDiscountAmount) && Number(form.studentDiscountAmount) < 0) {
    errors.studentDiscountAmount = 'Discount must be zero or greater.'
  }
  const discountSummary = getStudentDiscountSummary({
    totalCourseAmount: form.totalCourseAmount || form.courseAmount,
    discountType: form.discountType,
    discountValue: form.discountValue,
  })
  if (discountSummary.error) errors.studentDiscountAmount = discountSummary.error
  if (!safeTrim(form.courseMode)) errors.courseMode = 'Course mode is required.'
  if (!safeTrim(form.paymentPlanId)) errors.paymentPlanId = 'This field is required.'

  const resolvedStudentId = String(
    form.studentId || (String(form.studentIdSuffix || '').trim() ? `${STUDENT_ID_PREFIX}${String(form.studentIdSuffix || '').trim()}` : ''),
  ).trim().toLowerCase()
  const normalizedEmail = String(form.emailAddress || '').trim().toLowerCase()
  const normalizedMobile = String(form.mobileNumber || '').replace(/\D/g, '')
  const normalizedParentNumber = String(form.parentSpouseNumber || '').replace(/\D/g, '')

  if (resolvedStudentId) {
    const duplicateStudentId = students.find((student) => {
      const studentId = String(student?.studentId || '').trim().toLowerCase()
      return studentId && studentId === resolvedStudentId && !isCurrentStudentRecord(student, form)
    })

    if (duplicateStudentId) {
      errors.studentIdSuffix = 'Student ID already exists.'
    }
  }

  if (normalizedEmail) {
    const duplicateEmail = students.find((student) => {
      const studentEmail = getStudentEmail(student)
      return studentEmail && studentEmail === normalizedEmail && !isCurrentStudentRecord(student, form)
    })

    if (duplicateEmail) {
      errors.emailAddress = 'Email already exists.'
    }
  }

  if (normalizedMobile) {
    const duplicateMobile = students.find((student) => {
      return getStudentPhoneNumbers(student).includes(normalizedMobile) && !isCurrentStudentRecord(student, form)
    })

    if (duplicateMobile) {
      errors.mobileNumber = 'Mobile number already exists.'
    }
  }

  if (normalizedParentNumber) {
    const duplicateParentNumber = students.find((student) => (
      getStudentPhoneNumbers(student).includes(normalizedParentNumber)
      && !isCurrentStudentRecord(student, form)
    ))

    if (duplicateParentNumber) {
      errors.parentSpouseNumber = 'Parent/Spouse number already exists.'
    }
  }

  return errors
}

function getStudentIdSuffixError(form, students = []) {
  const suffix = String(form.studentIdSuffix || '').trim()
  if (!suffix) return 'Student ID is required.'
  if (!/^\d+$/.test(suffix)) return 'Only numbers are allowed.'

  const resolvedStudentId = buildStudentIdFromSuffix(suffix).trim().toLowerCase()

  if (!resolvedStudentId) return ''

  const duplicateStudentId = students.find((student) => {
    const studentId = String(student?.studentId || '').trim().toLowerCase()
    return studentId && studentId === resolvedStudentId && !isCurrentStudentRecord(student, form)
  })

  return duplicateStudentId ? 'Student ID already exists.' : ''
}
function computeBranchStudentPaymentSummary(stu = {}) {
  const totalFee = Number(
    stu.finalFee ?? stu.courseAmount ?? stu.totalAmount ?? stu.afterDiscount ?? 0
  )
  const installments = Array.isArray(stu.installmentSchedule) ? stu.installmentSchedule : []
  const paymentPlanInstallments = Array.isArray(stu.paymentPlan?.installments)
    ? stu.paymentPlan.installments
    : []
  const scheduleInstallments = installments.length ? installments : paymentPlanInstallments
  const paidAmount = scheduleInstallments.length
    ? scheduleInstallments.reduce(
        (sum, inst) => sum + Number(inst.paidAmount ?? inst.amountPaid ?? 0),
        0,
      )
    : Number(stu.paidAmount ?? stu.totalPaid ?? stu.amountPaid ?? 0)

  const nextInstallment = scheduleInstallments.find((installment) => {
    const amount = Number(installment.amount ?? installment.installmentAmount ?? 0)
    const paid = Number(installment.paidAmount ?? installment.amountPaid ?? 0)
    return paid < amount
  })

  const nextInstallmentAmount = nextInstallment
    ? Math.max(
        Number(nextInstallment.amount ?? nextInstallment.installmentAmount ?? 0) -
          Number(nextInstallment.paidAmount ?? nextInstallment.amountPaid ?? 0),
        0,
      )
    : 0

  const nextInstallmentLabel = nextInstallment
    ? `Installment ${nextInstallment.installmentNumber || nextInstallment.number || ''}`.trim()
    : ''

  const nextDueDate = nextInstallment?.dueDate ?? nextInstallment?.date ?? null

  const allInstallmentsPaid =
    scheduleInstallments.length > 0 &&
    scheduleInstallments.every((inst) => {
      const amount = Number(inst.amount ?? inst.installmentAmount ?? 0)
      const paid = Number(inst.paidAmount ?? inst.amountPaid ?? 0)
      return paid >= amount
    })

  const hasPartialInstallment =
    scheduleInstallments.length > 0 &&
    scheduleInstallments.some((inst) => {
      const amount = Number(inst.amount ?? inst.installmentAmount ?? 0)
      const paid = Number(inst.paidAmount ?? inst.amountPaid ?? 0)
      return paid > 0 && paid < amount
    })

  const isEffectivelyCompleted = scheduleInstallments.length > 0 && allInstallmentsPaid

  const displayPaidAmount = isEffectivelyCompleted ? totalFee : paidAmount
  const displayPendingAmount = isEffectivelyCompleted ? 0 : Math.max(totalFee - paidAmount, 0)

  let paymentStatus = 'Pending'
  if (isEffectivelyCompleted) {
    paymentStatus = 'Completed'
  } else if (hasPartialInstallment) {
    paymentStatus = 'Partially Paid'
  }

  return {
    totalFee,
    paidAmount: displayPaidAmount,
    pendingAmount: displayPendingAmount,
    nextInstallment,
    nextInstallmentAmount,
    nextInstallmentLabel,
    nextDueDate,
    paymentStatus,
  }
}

// Keep payment views aligned with the Student Management course ledger. A
// multi-course student has one student record, but the fee/payment values are
// stored in a shared installment schedule, so the dashboard must project that
// schedule back into one row per course.
function getBranchStudentCourseRows(stu = {}) {
  const enrollmentSource = Array.isArray(stu.courseEnrollments) && stu.courseEnrollments.length
    ? stu.courseEnrollments
    : Array.isArray(stu.courses) && stu.courses.length
      ? stu.courses
      : []
  const entries = [...new Map(enrollmentSource
    .filter((entry) => entry && typeof entry === 'object')
    .map((entry) => [
      String(entry.courseId || entry.id || entry.course?.id || '').trim() || String(entry.courseName || entry.name || ''),
      entry,
    ])).values()]

  if (entries.length < 2) {
    return [{ student: stu, summary: computeBranchStudentPaymentSummary(stu) }]
  }

  const arrangement = String(stu.arrangementType || stu.enrollmentType || '').trim().toUpperCase()
  const sequential = arrangement === 'SEQUENTIAL'
  const installments = Array.isArray(stu.installmentSchedule) ? stu.installmentSchedule : []
  const courses = entries.map((entry) => ({
    entry,
    courseId: String(entry.courseId || entry.id || entry.course?.id || '').trim(),
    courseName: String(entry.courseName || entry.name || entry.course?.name || 'Course').trim(),
    amount: Math.max(Number(String(
      entry.finalCourseAmount ?? entry.totalCourseAmount ?? entry.courseAmount ?? entry.totalAmount ?? entry.afterDiscount ?? 0,
    ).replace(/,/g, '')) || 0, 0),
    scheduled: 0,
    paid: 0,
    rows: [],
  }))

  const distribute = (amount, weights) => {
    const total = weights.reduce((sum, value) => sum + Math.max(Number(value) || 0, 0), 0)
    let assigned = 0
    return weights.map((weight, index) => {
      const part = index === weights.length - 1
        ? Math.max(Number(amount) - assigned, 0)
        : Math.round((Number(amount) * Math.max(Number(weight) || 0, 0)) / Math.max(total, 1))
      assigned += part
      return part
    })
  }
  const allocateSequentially = (amount, capacities) => {
    let remaining = Math.max(Number(amount) || 0, 0)
    return capacities.map((capacity) => {
      const part = Math.min(remaining, Math.max(Number(capacity) || 0, 0))
      remaining -= part
      return part
    })
  }

  installments.forEach((installment) => {
    const amount = Math.max(Number(installment.amount ?? installment.installmentAmount ?? 0) || 0, 0)
    const paid = Math.min(amount, Math.max(Number(installment.paidAmount ?? installment.amountPaid ?? 0) || 0))
    const saved = Array.isArray(installment.courseAllocations) ? installment.courseAllocations : []
    const weights = courses.map((course) => {
      const savedCourse = saved.find((allocation) => (
        (course.courseId && String(allocation.courseId || '').trim() === course.courseId) ||
        String(allocation.courseName || '').trim().toLowerCase() === course.courseName.toLowerCase()
      ))
      return Number(savedCourse?.allocatedAmount ?? savedCourse?.amount ?? 0) || course.amount
    })
    const allocationAmounts = saved.length
      ? courses.map((course, index) => {
          const savedCourse = saved.find((allocation) => (
            (course.courseId && String(allocation.courseId || '').trim() === course.courseId) ||
            String(allocation.courseName || '').trim().toLowerCase() === course.courseName.toLowerCase()
          ))
          return Number(savedCourse?.allocatedAmount ?? savedCourse?.amount ?? 0) || 0
        })
      : sequential
        ? allocateSequentially(amount, courses.map((course) => course.amount - course.scheduled))
        : distribute(amount, weights)
    const savedPaidAmounts = saved.length
      ? courses.map((course, index) => {
          const savedCourse = saved.find((allocation) => (
            (course.courseId && String(allocation.courseId || '').trim() === course.courseId) ||
            String(allocation.courseName || '').trim().toLowerCase() === course.courseName.toLowerCase()
          ))
          return Math.min(allocationAmounts[index], Number(savedCourse?.paidAmount ?? savedCourse?.amountPaid ?? 0) || 0)
        })
      : []
    const paidAmounts = saved.length && savedPaidAmounts.some((value) => value > 0)
      ? savedPaidAmounts
      : sequential
        ? allocateSequentially(paid, allocationAmounts)
        : distribute(paid, weights)

    courses.forEach((course, index) => {
      const allocatedAmount = allocationAmounts[index]
      if (allocatedAmount <= 0 && sequential) return
      const allocatedPaid = Math.min(allocatedAmount, paidAmounts[index])
      course.scheduled += allocatedAmount
      course.paid += allocatedPaid
      course.rows.push({ ...installment, amount: allocatedAmount, paidAmount: allocatedPaid })
    })
  })

  return courses.map((course) => {
    const totalFee = course.amount
    const paidAmount = Math.min(totalFee, course.paid || (!installments.length ? Number(course.entry.paidAmount || 0) : 0))
    const nextInstallment = course.rows.find((installment) => Number(installment.paidAmount ?? installment.amountPaid ?? 0) < Number(installment.amount ?? installment.installmentAmount ?? 0))
    const nextInstallmentAmount = nextInstallment
      ? Math.max(Number(nextInstallment.amount ?? nextInstallment.installmentAmount ?? 0) - Number(nextInstallment.paidAmount ?? nextInstallment.amountPaid ?? 0), 0)
      : 0
    const nextDueDate = nextInstallment?.dueDate || nextInstallment?.date || null
    const allInstallmentsPaid = course.rows.length > 0 && course.rows.every((installment) => {
      const amount = Number(installment.amount ?? installment.installmentAmount ?? 0)
      const paid = Number(installment.paidAmount ?? installment.amountPaid ?? 0)
      return amount > 0 && paid >= amount
    })
    const hasPartialInstallment = course.rows.some((installment) => {
      const amount = Number(installment.amount ?? installment.installmentAmount ?? 0)
      const paid = Number(installment.paidAmount ?? installment.amountPaid ?? 0)
      return amount > 0 && paid > 0 && paid < amount
    })
    const isCompleted = allInstallmentsPaid
    const isOverdue = !isCompleted && nextDueDate && new Date(nextDueDate) < new Date()
    const paymentStatus = isCompleted
      ? 'Completed'
      : isOverdue
        ? 'Overdue'
        : hasPartialInstallment
          ? 'Partially Paid'
          : 'Pending'
    const student = {
      ...stu,
      courseId: course.courseId || stu.courseId,
      courseName: course.courseName,
      courseAmount: totalFee,
      finalFee: totalFee,
      totalAmount: totalFee,
      afterDiscount: totalFee,
      installmentSchedule: course.rows,
    }
    return {
      student,
      summary: {
        totalFee,
        paidAmount: isCompleted ? totalFee : paidAmount,
        pendingAmount: isCompleted ? 0 : Math.max(totalFee - paidAmount, 0),
        nextInstallment,
        nextInstallmentAmount,
        nextInstallmentLabel: nextInstallment ? `Installment ${nextInstallment.installmentNumber || nextInstallment.number || ''}`.trim() : '',
        nextDueDate,
        paymentStatus,
      },
    }
  })
}

function expandBranchPaymentRecordByCourse(record = {}, student = {}) {
  const enrollmentSource = Array.isArray(student.courseEnrollments) && student.courseEnrollments.length
    ? student.courseEnrollments
    : Array.isArray(student.courses) && student.courses.length ? student.courses : []
  if (enrollmentSource.length < 2) return [record]

  const arrangement = String(student.arrangementType || student.enrollmentType || '').trim().toUpperCase()
  if (arrangement !== 'PARALLEL') return [record]

  const courseRows = getBranchStudentCourseRows(student)
  const installmentNumber = getBranchPaymentHistoryInstallmentNumber(record)
  const sourceInstallment = (Array.isArray(student.installmentSchedule) ? student.installmentSchedule : []).find((item, index) => Number(item.installmentNumber || item.number || index + 1) === installmentNumber)
  const allocations = Array.isArray(sourceInstallment?.courseAllocations) ? sourceInstallment.courseAllocations : []
  const weights = courseRows.map(({ summary }) => summary.totalFee)
  const allocatedAmounts = allocations.length
    ? courseRows.map(({ student: courseStudent }) => {
        const allocation = allocations.find((item) => String(item.courseId || '').trim() === String(courseStudent.courseId || '').trim() || String(item.courseName || '').trim().toLowerCase() === String(courseStudent.courseName || '').trim().toLowerCase())
        return Number(allocation?.allocatedAmount ?? allocation?.amount ?? 0) || 0
      })
    : []
  const splitAmounts = allocations.length
    ? (() => {
        const amount = Number(record.amount || 0)
        const total = allocatedAmounts.reduce((sum, value) => sum + value, 0)
        let assigned = 0
        return allocatedAmounts.map((value, index) => {
          const part = index === allocatedAmounts.length - 1
            ? Math.max(amount - assigned, 0)
            : Math.round((amount * value) / Math.max(total, 1))
          assigned += part
          return part
        })
      })()
    : (() => {
        const amount = Number(record.amount || 0)
        const total = weights.reduce((sum, value) => sum + value, 0)
        return weights.map((weight, index) => index === weights.length - 1 ? Math.max(amount - weights.slice(0, index).reduce((sum, value) => sum + Math.round((amount * value) / Math.max(total, 1)), 0), 0) : Math.round((amount * weight) / Math.max(total, 1)))
      })()
  return courseRows.map(({ student: courseStudent }, index) => ({
    ...record,
    id: `${record.id}::${courseStudent.courseId || index}`,
    course: courseStudent.courseName,
    courseId: courseStudent.courseId,
    amount: splitAmounts[index],
  })).filter((item) => item.amount > 0)
}

function branchAmountInWords(value) {
  const amount = Math.floor(Number(value) || 0)
  if (amount === 0) return 'Zero Rupees Only'
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const belowThousand = (number) => {
    let result = ''
    if (number >= 100) { result += `${ones[Math.floor(number / 100)]} Hundred `; number %= 100 }
    if (number >= 20) { result += `${tens[Math.floor(number / 10)]} `; number %= 10 }
    if (number > 0) result += `${ones[number]} `
    return result.trim()
  }
  let remaining = amount
  const parts = []
  const crore = Math.floor(remaining / 10000000); remaining %= 10000000
  const lakh = Math.floor(remaining / 100000); remaining %= 100000
  const thousand = Math.floor(remaining / 1000); remaining %= 1000
  if (crore) parts.push(`${belowThousand(crore)} Crore`)
  if (lakh) parts.push(`${belowThousand(lakh)} Lakh`)
  if (thousand) parts.push(`${belowThousand(thousand)} Thousand`)
  if (remaining) parts.push(belowThousand(remaining))
  return `Rupees ${parts.join(' ')} Only`
}

function getBranchSequentialCourseInstallments(student = {}, enrollments = [], selectedEnrollment = {}) {
  const explicit = selectedEnrollment.installmentSchedule || selectedEnrollment.paymentPlan?.installments
  const all = Array.isArray(student.installmentSchedule) ? student.installmentSchedule : []
  if (!all.length && Array.isArray(explicit) && explicit.length) return explicit
  const selectedIndex = enrollments.indexOf(selectedEnrollment)
  if (!all.length || selectedIndex < 0) return Array.isArray(explicit) ? explicit : []
  const counts = enrollments.map((enrollment) => Math.max(Number(enrollment.installmentCount || enrollment.paymentPlanInstallmentCount || enrollment.paymentPlan?.installmentCount || enrollment.installmentSchedule?.length || enrollment.paymentPlan?.installments?.length || 0), 0))
  const unknownIndexes = counts.map((value, index) => value ? -1 : index).filter((index) => index >= 0)
  const remaining = Math.max(all.length - counts.reduce((sum, value) => sum + value, 0), 0)
  if (unknownIndexes.length) {
    const each = Math.floor(remaining / unknownIndexes.length)
    unknownIndexes.forEach((index, position) => { counts[index] = each + (position < remaining % unknownIndexes.length ? 1 : 0) })
  } else if (selectedIndex === counts.length - 1 && remaining > 0) {
    // Keep all remaining shared-schedule installments with the final
    // sequential course when older records have an incomplete plan count.
    counts[selectedIndex] += remaining
  }
  const offset = counts.slice(0, selectedIndex).reduce((sum, value) => sum + value, 0)
  const sharedSlice = all.slice(offset, offset + counts[selectedIndex])
  return sharedSlice.length ? sharedSlice : (Array.isArray(explicit) ? explicit : [])
}

function downloadBranchStudentReceipt(payment = {}, student = {}, context = {}) {
  const studentEnrollments = Array.isArray(student.courseEnrollments)
    ? student.courseEnrollments
    : Array.isArray(student.courses) ? student.courses : []
  const isSequentialReceipt = String(student.arrangementType || student.enrollmentType || '').trim().toUpperCase() === 'SEQUENTIAL'
  const isParallelReceipt = String(student.arrangementType || student.enrollmentType || '').trim().toUpperCase() === 'PARALLEL' && studentEnrollments.length > 1
  const selectedSequentialEnrollment = isSequentialReceipt
    ? studentEnrollments.find((enrollment) => (
        (payment.courseId && String(enrollment?.courseId || enrollment?.id || '').trim() === String(payment.courseId).trim()) ||
        (payment.course && String(enrollment?.courseName || enrollment?.name || enrollment?.course?.name || '').trim().toLowerCase() === String(payment.course).trim().toLowerCase())
      ))
    : null
  const receiptStudent = isSequentialReceipt && selectedSequentialEnrollment
    ? {
        ...student,
        ...selectedSequentialEnrollment,
        courseName: selectedSequentialEnrollment.courseName || selectedSequentialEnrollment.course?.name || payment.course || student.courseName,
        courseId: selectedSequentialEnrollment.courseId || selectedSequentialEnrollment.id || payment.courseId || student.courseId,
        finalFee: selectedSequentialEnrollment.finalCourseAmount ?? selectedSequentialEnrollment.afterDiscount ?? selectedSequentialEnrollment.totalAmount ?? selectedSequentialEnrollment.totalCourseAmount ?? selectedSequentialEnrollment.courseAmount ?? 0,
        totalCourseFee: selectedSequentialEnrollment.finalCourseAmount ?? selectedSequentialEnrollment.afterDiscount ?? selectedSequentialEnrollment.totalAmount ?? selectedSequentialEnrollment.totalCourseAmount ?? selectedSequentialEnrollment.courseAmount ?? 0,
        installmentSchedule: getBranchSequentialCourseInstallments(student, studentEnrollments, selectedSequentialEnrollment),
      }
    : student
  const receiptCourseName = isParallelReceipt
    ? studentEnrollments
        .map((enrollment) => enrollment?.courseName || enrollment?.course?.name || enrollment?.name || '')
        .map((name) => String(name).trim())
        .filter(Boolean)
        .filter((name, index, names) => names.indexOf(name) === index)
        .join(' + ') || receiptStudent.courseName || receiptStudent.courseInterested || payment.course || '-'
    : receiptStudent.courseName || receiptStudent.courseInterested || payment.course || '-'
  const paymentSummary = computeBranchStudentPaymentSummary(receiptStudent)
  const receiptBatchNames = [
    ...(isSequentialReceipt
      ? [selectedSequentialEnrollment?.batchName || selectedSequentialEnrollment?.batch || selectedSequentialEnrollment?.batchId || student.batchName || student.batch]
      : studentEnrollments.map((enrollment) => enrollment?.batchName || enrollment?.batch || enrollment?.batchId || '')),
    ...(isSequentialReceipt ? [] : [student.batchName, student.batch]),
  ]
    .map((value) => String(value || '').trim())
    .filter(Boolean)
    .filter((value, index, values) => values.indexOf(value) === index)
  const receiptNumber = payment.receiptNumber || payment.id || 'Receipt'
  const amount = Number(payment.amount ?? payment.paidAmount ?? payment.credit ?? 0)
  const sourceReceiptInstallments = Array.isArray(receiptStudent.installmentSchedule) ? receiptStudent.installmentSchedule : []
  const paymentInstallmentNumber = getBranchPaymentHistoryInstallmentNumber(payment)
  const paymentInstallmentIndex = sourceReceiptInstallments.findIndex((installment, index) => (
    Number(installment.installmentNumber || installment.number || index + 1) === paymentInstallmentNumber
  ))
  const amountMatchedReceiptIndex = sourceReceiptInstallments.findIndex((installment) => (
    Number(installment.amount ?? installment.installmentAmount ?? 0) > 0 &&
    Math.abs(Number(installment.amount ?? installment.installmentAmount ?? 0) - amount) < 0.01
  ))
  const receiptPaymentFor = amountMatchedReceiptIndex >= 0
    ? `Installment ${amountMatchedReceiptIndex + 1}`
    : paymentInstallmentIndex >= 0
      ? `Installment ${paymentInstallmentIndex + 1}`
    : payment.payAgainst || 'Payment'
  const receiptInstallments = sourceReceiptInstallments.map((installment, index) => ({
    ...installment,
    installmentNumber: index + 1,
    number: index + 1,
  }))
  const matchedReceiptInstallment = paymentInstallmentIndex >= 0 ? sourceReceiptInstallments[paymentInstallmentIndex] : null
  const currentPaymentAlreadyApplied = Boolean(
    matchedReceiptInstallment &&
    Number(matchedReceiptInstallment.paidAmount ?? matchedReceiptInstallment.amountPaid ?? 0) >= Number(matchedReceiptInstallment.amount ?? matchedReceiptInstallment.installmentAmount ?? 0),
  )
  const previouslyPaidForReceipt = currentPaymentAlreadyApplied
    ? Math.max(Number(paymentSummary.paidAmount || 0) - amount, 0)
    : Number(paymentSummary.paidAmount || 0)
  const totalPaidForReceipt = Math.min(Number(paymentSummary.totalFee || 0), previouslyPaidForReceipt + amount)
  const previouslyPaidLabel = hasSalesCollectedAmount(receiptStudent, payment) ? 'Sales Collected' : 'Previously Paid'
  const html = buildModernPaymentReceiptHtml({
    logoUrl: `${window.location.origin}/logo.png`,
    instituteName: context.branchProfile?.branchName || 'CISPRO',
    branchAddress: context.branchProfile?.branchAddress || context.branchLocation || '-',
    branchPhone: context.branchProfile?.branchPhone || context.branchProfile?.phone || context.branchProfile?.mobileNumber || '-',
    branchEmail: context.branchEmail || '-',
    studentName: receiptStudent.studentName || payment.studentName || 'Student',
    studentId: receiptStudent.studentId || payment.studentId || '-',
    courseName: receiptCourseName,
    batchName: receiptBatchNames.join(' + ') || student.batchId || '-',
    studentPhone: receiptStudent.mobileNumber || '-',
    receiptNumber,
    receiptDate: payment.date || formatStudentDate(payment.dateRaw),
    paymentDate: payment.date || formatStudentDate(payment.dateRaw),
    paymentFor: receiptPaymentFor,
    paymentMode: payment.paymentMode || payment.mode || '-',
    transactionReference: payment.transactionReference || '-',
    collectedBy: context.branchAdminDisplay || payment.collectedBy || payment.collectedByName || payment.collectorName || payment.createdByName || payment.createdBy || payment.branchAdminName || student.branchAdminName || context.branchProfile?.branchAdminName || '-',
    notes: payment.notes || '-',
    totalCourseFee: paymentSummary.totalFee,
    previouslyPaid: previouslyPaidForReceipt,
    previouslyPaidLabel,
    currentPayment: amount,
    totalPaid: totalPaidForReceipt,
    balance: Math.max(Number(paymentSummary.totalFee || 0) - totalPaidForReceipt, 0),
    installments: receiptInstallments,
    amountInWords: branchAmountInWords(amount),
    compactReceipt: true,
    paymentAlreadyApplied: currentPaymentAlreadyApplied,
  })
  const receiptElement = document.createElement('div')
  receiptElement.innerHTML = html
  receiptElement.style.position = 'fixed'
  receiptElement.style.left = '12px'
  receiptElement.style.top = '0'
  receiptElement.style.width = '794px'
  receiptElement.style.zIndex = '-1'
  receiptElement.style.background = '#ffffff'
  document.body.appendChild(receiptElement)

  html2pdf()
    .set({
      margin: 0,
      filename: `Payment_Receipt_${String(receiptNumber).replace(/[^a-z0-9_-]/gi, '-')}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
      pagebreak: { mode: ['css', 'legacy'], avoid: ['.card', '.meta-grid', '.amount-box', '.payment-status', '.next-payment', '.receipt-footer', 'tr'] },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    })
    .from(receiptElement.querySelector('.receipt-page'))
    .save()
    .finally(() => receiptElement.remove())
}

function getDashboardInstallments(student = {}) {
  if (Array.isArray(student.installmentSchedule) && student.installmentSchedule.length) {
    return student.installmentSchedule
  }

  const legacyInstallments = [
    ['firstInstallmentAmount', 'firstInstallmentDate', 'firstInstallmentStatus', 'firstInstallmentPaidAt'],
    ['secondInstallmentAmount', 'secondDueDate', 'secondInstallmentStatus', 'secondInstallmentPaidAt'],
    ['thirdInstallmentAmount', 'thirdDueDate', 'thirdInstallmentStatus', 'thirdInstallmentPaidAt'],
    ['fourthInstallmentAmount', 'fourthDueDate', 'fourthInstallmentStatus', 'fourthInstallmentPaidAt'],
  ]

  return legacyInstallments.reduce((items, [amountKey, dateKey, statusKey, paidAtKey], index) => {
    const amount = Number(student[amountKey] ?? 0)
    const dueDate = student[dateKey] || ''
    const status = String(student[statusKey] || '').trim().toLowerCase()
    if (!amount && !dueDate && !status) return items

    items.push({
      installmentNumber: index + 1,
      amount,
      dueDate,
      paidAmount: status === 'paid' ? amount : Number(student[`${amountKey}Paid`] ?? 0),
      paymentDate: student[paidAtKey] || '',
      status,
    })
    return items
  }, [])
}

function getDashboardDateValue(value) {
  if (!value) return ''
  const dateText = String(value).trim()
  if (/^\d{4}-\d{2}-\d{2}/.test(dateText)) return dateText.slice(0, 10)
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return getLocalDateValue(date)
}

function getBranchDashboardDateRange(preset, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (preset === 'TODAY') return { from: getDashboardDateValue(today), to: getDashboardDateValue(today) }
  if (preset === 'THIS_WEEK') {
    const monday = new Date(today)
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
    return { from: getDashboardDateValue(monday), to: getDashboardDateValue(today) }
  }
  if (preset === 'THIS_MONTH') {
    return { from: getDashboardDateValue(new Date(today.getFullYear(), today.getMonth(), 1)), to: getDashboardDateValue(today) }
  }
  return { from: getDashboardDateValue(new Date(today.getFullYear(), today.getMonth(), 1)), to: getDashboardDateValue(today) }
}

function isCompletedCourseForAdmissionsCount(student = {}) {
  const lifecycleValues = [
    student.status,
    student.currentStatus,
    student.studentStatus,
    student.lifecycleStatus,
    student.studentLifecycleStatus,
    student.recordStatus,
  ].map((value) => String(value || '').trim().toLowerCase().replace(/[\s_-]+/g, ''))
  if (lifecycleValues.some((value) => value === 'completed' || value === 'completedstudent')) return true
  if (student.courseCompletedAt || student.completedAt) return true

  const progressValues = [student.courseProgress, student.courseCompletionPercentage, student.progress]
  if (progressValues.some((value) => Number.isFinite(Number(value)) && Number(value) >= 100)) return true

  const enrollments = Array.isArray(student.courseEnrollments) ? student.courseEnrollments : []
  return enrollments.some((entry) => {
    const status = String(entry?.status || entry?.recordStatus || entry?.studentStatus || '').trim().toLowerCase().replace(/[\s_-]+/g, '')
    return status === 'completed' || Boolean(entry?.courseCompletedAt || entry?.completedAt)
  })
}

function isUploadedCompletedStudentReportRecord(student = {}) {
  const importMarker = [
    student.isCompletedStudentImport,
    student.completedStudentImport,
    student.isHistoricalStudent,
    student.historicalImport,
  ].some((value) => value === true || String(value || '').trim().toLowerCase() === 'true')
  const sourceMarker = [
    student.source,
    student.sourceType,
    student.recordType,
    student.importSource,
    student.lifecycleSource,
  ].some((value) => String(value || '').trim().toUpperCase().replace(/[\s-]+/g, '_').includes('COMPLETED_STUDENT'))
  const reportFieldMarker = [
    student.databaseSource,
    student.courseStartingDate,
    student.courseEndingDate,
    student.certificationStatus,
    student.certificateIssuedDate,
    student.academicProject,
    student.placement,
  ].some((value) => value !== undefined && value !== null && String(value).trim() !== '')
  const importedLifecycleValues = [
    student.importedLifecycleStatus,
    ...(Array.isArray(student.courseEnrollments) ? student.courseEnrollments.map((entry) => entry?.importedLifecycleStatus) : []),
  ]
  const importedLifecycleMarker = importedLifecycleValues.some((value) => ['COMPLETED', 'DISCONTINUED'].includes(String(value || '').trim().toUpperCase()))
  const importedAcademicResultsMarker = Boolean(
    student.importedAcademicResults &&
    typeof student.importedAcademicResults === 'object' &&
    !Array.isArray(student.importedAcademicResults),
  )
  const uploadedStudentStatuses = [
    student.studentStatus,
    student.status,
    student.lifecycleStatus,
    student.studentLifecycleStatus,
    student.recordStatus,
  ].map((value) => String(value || '').trim().toLowerCase().replace(/[\s_-]+/g, ' '))
  const reportStudentStatusMarker = uploadedStudentStatuses.some((value) => ['completed student', 'completed students', 'discontinued student', 'discontinued students'].includes(value))

  // Legacy completed-student uploads created before the import marker was
  // persisted may only have a completed lifecycle/date and no enrollment
  // metadata. Reuse the report-record classifier as a safe fallback so those
  // old rows cannot recreate progress alerts after login.
  return importMarker || sourceMarker || reportFieldMarker || importedLifecycleMarker || importedAcademicResultsMarker || reportStudentStatusMarker || isCompletedStudentReportRecord(student)
}

function isSuccessfulDashboardPayment(payment = {}) {
  const status = String(
    payment.status ?? payment.paymentStatus ?? payment.paymentState ?? payment.transactionStatus ?? '',
  ).trim().toLowerCase()

  if (!status) return Number(payment.amount || 0) > 0

  return ['success', 'successful', 'paid', 'completed', 'complete', 'cleared', 'approved', 'settled'].includes(status)
}

function getDashboardPaymentMoment(value) {
  const dateValue = getDashboardDateValue(value)
  const today = getDashboardDateValue(new Date())
  const yesterdayDate = new Date()
  yesterdayDate.setDate(yesterdayDate.getDate() - 1)
  const yesterday = getDashboardDateValue(yesterdayDate)
  const time = value ? new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''

  if (dateValue === today) return `Today, ${time}`
  if (dateValue === yesterday) return `Yesterday, ${time}`
  return value ? `${new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}, ${time}` : 'Payment date unavailable'
}

function getDashboardDueMeta(value) {
  const dueDate = getDashboardDateValue(value)
  const today = getDashboardDateValue(new Date())
  const tomorrowDate = new Date()
  tomorrowDate.setDate(tomorrowDate.getDate() + 1)
  const tomorrow = getDashboardDateValue(tomorrowDate)

  if (dueDate < today) return { label: 'Overdue', tone: 'overdue' }
  if (dueDate === today) return { label: 'Due Today', tone: 'today' }
  if (dueDate === tomorrow) return { label: 'Due Tomorrow', tone: 'tomorrow' }
  return { label: 'Due Soon', tone: 'soon' }
}

function getBranchStudentInstallmentProgress(stu = {}) {
  const installments = Array.isArray(stu.installmentSchedule)
    ? stu.installmentSchedule
    : Array.isArray(stu.paymentPlan?.installments)
      ? stu.paymentPlan.installments
      : []
  const statusFields = [
    stu.firstInstallmentStatus,
    stu.secondInstallmentStatus,
    stu.thirdInstallmentStatus,
    stu.fourthInstallmentStatus,
  ].filter((value) => String(value || '').trim() !== '')

  const explicitCounts = [
    stu.installmentCount,
    stu.totalInstallments,
    stu.paymentPlanInstallmentCount,
    stu.paymentPlan?.installmentCount,
    stu.paymentPlan?.count,
    Array.isArray(stu.paymentPlan?.installments) ? stu.paymentPlan.installments.length : 0,
  ]
    .map((value) => Number(value || 0))
    .filter((value) => Number.isFinite(value) && value > 0)

  const totalInstallments = Math.max(
    installments.length,
    statusFields.length,
    ...explicitCounts,
  )

  const clampPercentage = (value) => {
    if (!Number.isFinite(value)) return 0
    return Math.min(100, Math.max(0, value))
  }

  const paidInstallments = installments.length
    ? installments.reduce((count, inst) => {
        const amount = Number(inst.amount ?? inst.installmentAmount ?? 0)
        const paid = Number(inst.paidAmount ?? inst.amountPaid ?? 0)
        const status = String(inst.status ?? inst.paymentStatus ?? '').trim().toLowerCase()

        if (status === 'paid' || (amount > 0 && paid >= amount) || (!amount && paid > 0)) {
          return count + 1
        }

        return count
      }, 0)
    : [
        stu.firstInstallmentStatus,
        stu.secondInstallmentStatus,
        stu.thirdInstallmentStatus,
        stu.fourthInstallmentStatus,
      ].reduce((count, status) => {
        return String(status || '').trim().toLowerCase() === 'paid' ? count + 1 : count
      }, 0)

  const totalWeight = totalInstallments > 0 ? 100 / totalInstallments : 0

  const installmentBasedProgress = installments.length
    ? installments.reduce((sum, inst) => {
        const amount = Number(inst.amount ?? inst.installmentAmount ?? 0)
        const paid = Number(inst.paidAmount ?? inst.amountPaid ?? 0)
        const status = String(inst.status ?? inst.paymentStatus ?? '').trim().toLowerCase()

        let installmentRatio = 0

        if (amount > 0) {
          installmentRatio = Math.min(1, Math.max(0, paid / amount))
        } else if (status === 'paid' || paid > 0) {
          installmentRatio = 1
        }

        return sum + (installmentRatio * totalWeight)
      }, 0)
    : 0

  const statusBasedProgress = !installments.length && totalInstallments > 0
    ? (paidInstallments / totalInstallments) * 100
    : 0

  const fallbackAmountPaid = Number(stu.paidAmount ?? stu.totalPaid ?? stu.amountPaid ?? 0)
  const fallbackTotalAmount = Number(stu.finalFee ?? stu.courseAmount ?? stu.totalAmount ?? stu.afterDiscount ?? 0)
  const amountBasedProgress = !installments.length && fallbackTotalAmount > 0
    ? (fallbackAmountPaid / fallbackTotalAmount) * 100
    : 0

  const paidInstallmentPercentage = clampPercentage(
    installments.length
      ? installmentBasedProgress
      : Math.max(statusBasedProgress, amountBasedProgress),
  )

  return {
    paidInstallments,
    totalInstallments,
    paidInstallmentPercentage,
  }
}

function formatBranchRupees(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`
}

function formatBranchPercentage(value) {
  if (!Number.isFinite(value)) return '0'
  const rounded = Math.round(value * 100) / 100
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/\.?0+$/, '')
}

function formatPaidPercentage(value) {
  if (!Number.isFinite(value)) return '0'
  const clamped = Math.min(100, Math.max(0, value))
  return String(Math.ceil(clamped - 0.5))
}

function normalizeBranchStudentLookupKey(student = {}) {
  return String(student?.id || student?.studentId || '').trim().toLowerCase()
}

function getBranchStudentLookupKeys(student = {}) {
  return Array.from(
    new Set(
      [
        student?.id,
        student?.studentId,
        student?.recordId,
        student?._recordId,
        student?.originalStudentId,
        student?._originalStudentId,
      ]
        .map((value) => String(value || '').trim().toLowerCase())
        .filter(Boolean),
    ),
  )
}

function getAssignedBranchFaculty(student = {}, facultyRecords = []) {
  const studentFacultyId = String(
    student?.facultyId ||
    student?.branchFacultyId ||
    student?.facultyUserId ||
    student?.faculty?.id ||
    student?.faculty?.facultyId ||
    student?.faculty?.facultyUserId ||
    student?.faculty?.userId ||
    student?.course?.facultyId ||
    student?.course?.facultyUserId ||
    '',
  ).trim().toLowerCase()
  const studentFacultyName = String(
    student?.facultyName ||
    student?.faculty?.name ||
    student?.faculty?.facultyName ||
    student?.course?.facultyName ||
    '',
  ).trim().toLowerCase()
  if (!studentFacultyId && !studentFacultyName) return null

  return (Array.isArray(facultyRecords) ? facultyRecords : []).find((faculty) => {
    const facultyId = String(
      faculty?.id ||
      faculty?.facultyId ||
      faculty?.facultyUserId ||
      faculty?.userId ||
      faculty?.branchFacultyId ||
      '',
    ).trim().toLowerCase()
    const facultyName = String(faculty?.name || faculty?.facultyName || faculty?.fullName || '').trim().toLowerCase()
    return (studentFacultyId && facultyId && studentFacultyId === facultyId)
      || (studentFacultyName && facultyName && studentFacultyName === facultyName)
  }) || null
}

function getBranchStudentCalendarFaculty(student = {}, facultyRecords = [], batchGroups = []) {
  const faculty = getAssignedBranchFaculty(student, facultyRecords)
  const studentBatchId = String(student?.batchId || student?.batchEntryId || '').trim().toLowerCase()
  const studentBatchName = String(student?.batchName || student?.batch || '').trim().toLowerCase()
  const studentCourseId = String(student?.courseId || student?.course?.id || '').trim().toLowerCase()
  const studentFacultyId = String(
    student?.facultyId ||
    student?.branchFacultyId ||
    student?.facultyUserId ||
    student?.faculty?.id ||
    student?.faculty?.facultyId ||
    student?.faculty?.facultyUserId ||
    student?.faculty?.userId ||
    student?.course?.facultyId ||
    student?.course?.facultyUserId ||
    '',
  ).trim().toLowerCase()
  let matchedBatch = null

  for (const group of Array.isArray(batchGroups) ? batchGroups : []) {
    const groupCourseId = String(group?.courseId || group?.branchCourseId || '').trim().toLowerCase()
    if (studentCourseId && groupCourseId && studentCourseId !== groupCourseId) continue
    matchedBatch = (Array.isArray(group?.batches) ? group.batches : []).find((batch) => {
      const batchId = String(batch?.batchId || batch?.id || '').trim().toLowerCase()
      const batchName = String(batch?.batchName || batch?.name || '').trim().toLowerCase()
      const batchFacultyId = String(
        batch?.facultyId ||
        batch?.facultyUserId ||
        batch?.faculty?.id ||
        batch?.faculty?.facultyId ||
        '',
      ).trim().toLowerCase()
      if (studentFacultyId && batchFacultyId && studentFacultyId !== batchFacultyId) return false
      return (studentBatchId && batchId === studentBatchId) || (studentBatchName && batchName === studentBatchName)
    }) || null
    if (matchedBatch) break
  }

  if (!faculty && !matchedBatch) return null
  const facultyBatches = Array.isArray(faculty?.batchEntries) && faculty.batchEntries.length
    ? faculty.batchEntries
    : matchedBatch ? [matchedBatch] : []

  return {
    ...(faculty || {}),
    weeklyOffDay: faculty?.weeklyOffDay || faculty?.weekOffDay || faculty?.facultyWeeklyOffDay || faculty?.defaultWeeklyOffDay || matchedBatch?.weeklyOffDay || matchedBatch?.weekOffDay || matchedBatch?.facultyWeeklyOffDay || '',
    batchEntries: facultyBatches.map((batch) => ({
      ...batch,
      weeklyOffDay: batch?.weeklyOffDay || batch?.weekOffDay || batch?.facultyWeeklyOffDay || '',
    })),
  }
}

function resolveBranchStudentCourse(student = {}, courses = []) {
  const studentCourseId = String(student?.courseId || student?.course?.id || '').trim()
  const studentCourseCode = String(student?.courseCode || student?.course?.courseCode || '').trim().toLowerCase()
  const studentCourseName = String(
    student?.courseName ||
    student?.courseInterested ||
    student?.course?.name ||
    '',
  ).trim().toLowerCase()
  const studentFacultyId = String(student?.facultyId || student?.course?.facultyId || '').trim().toLowerCase()
  const studentFacultyName = String(student?.facultyName || student?.course?.facultyName || '').trim().toLowerCase()

  const matchesFaculty = (course = {}) => {
    const assignedFaculty = Array.isArray(course?.assignedFaculty) ? course.assignedFaculty : []
    if (!assignedFaculty.length) return false

    return assignedFaculty.some((faculty) => {
      const facultyId = String(faculty?.id || faculty?.facultyId || faculty?.facultyUserId || '').trim().toLowerCase()
      const facultyName = String(faculty?.name || faculty?.facultyName || '').trim().toLowerCase()
      return (
        (studentFacultyId && facultyId && facultyId === studentFacultyId) ||
        (studentFacultyName && facultyName && facultyName === studentFacultyName)
      )
    })
  }

  if (studentCourseId) {
    const matchedCourse = Array.isArray(courses)
      ? courses.find((course) => String(course?.id || '').trim() === studentCourseId)
      : null

    if (matchedCourse) {
      return matchedCourse
    }
  }

  if (studentCourseCode) {
    const matchedCourseByCode = Array.isArray(courses)
      ? courses.find((course) => String(course?.courseCode || '').trim().toLowerCase() === studentCourseCode)
      : null

    if (matchedCourseByCode) {
      return matchedCourseByCode
    }
  }

  if (studentCourseName) {
    const matchedCourseByName = Array.isArray(courses)
      ? courses.find((course) => {
          const courseName = String(course?.name || course?.courseName || course?.title || '').trim().toLowerCase()
          return courseName && courseName === studentCourseName
        })
      : null

    if (matchedCourseByName) {
      return matchedCourseByName
    }
  }

  const matchedCourseByFaculty = Array.isArray(courses)
    ? courses.find((course) => matchesFaculty(course))
    : null

  if (matchedCourseByFaculty) {
    return matchedCourseByFaculty
  }

  if (student && typeof student.course === 'object') {
    return student.course
  }

  return null
}

function formatBranchPaymentDate(date) {
  if (!date) return '-'
  const parsedDate = new Date(date)
  if (Number.isNaN(parsedDate.getTime())) return '-'
  return parsedDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function resolveBranchPaymentMode(record = {}) {
  const candidates = [
    record.paymentMode,
    record.mode,
    record.paymentMethod,
    record.method,
    record.transactionMode,
    record.modeOfPayment,
    record.paymentType,
    record.actualPaymentMode,
  ]

  const firstNonEmpty = candidates.find((value) => {
    const text = String(value || '').trim()
    return text && !/^installment(s)?$/i.test(text)
  })
  const mode = String(firstNonEmpty || '').trim()

  if (!mode) return '-'
  if (/^installment(s)?$/i.test(mode)) return '-'

  return mode
}

function formatBranchPaymentMode(record = {}) {
  const resolvedMode = resolveBranchPaymentMode(record)
  if (resolvedMode !== '-') {
    return resolvedMode
  }

  const fallbackMode = String(record.paymentMode || record.mode || '').trim()
  if (/^installment(s)?$/i.test(fallbackMode)) {
    return 'Installment'
  }

  return fallbackMode || '-'
}

function getBranchPaymentStatusTone(record = {}) {
  const rawStatus = String(
    record.status ||
    record.paymentStatus ||
    record.paymentState ||
    record.transactionStatus ||
    '',
  ).trim().toLowerCase()

  if (!rawStatus) {
    return Number(record.amount || record.paidAmount || 0) > 0 ? 'paid' : 'pending'
  }

  if (/(paid|completed|successful|success|cleared|approved|settled)/.test(rawStatus)) {
    return 'paid'
  }

  if (/(partial|partially)/.test(rawStatus)) {
    return 'partial'
  }

  if (/overdue/.test(rawStatus)) {
    return 'overdue'
  }

  if (/(due|pending|upcoming)/.test(rawStatus)) {
    return 'pending'
  }

  return 'neutral'
}

function getBranchPaymentStatusLabel(record = {}) {
  const rawStatus = String(
    record.status ||
    record.paymentStatus ||
    record.paymentState ||
    record.transactionStatus ||
    '',
  ).trim()

  if (!rawStatus) {
    return Number(record.amount || record.paidAmount || 0) > 0 ? 'Paid' : 'Pending'
  }

  const tone = getBranchPaymentStatusTone(record)
  if (tone === 'partial') return 'Partially Paid'

  return rawStatus
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function getBranchPaymentReceiptNumber(record = {}) {
  return String(
    record.receiptNumber ||
    record.receiptNo ||
    record.receipt ||
    record.receiptId ||
    record.id ||
    '',
  ).trim()
}

function getBranchPaymentTransactionReference(record = {}) {
  return String(
    record.transactionReference ||
    record.transactionRef ||
    record.referenceNumber ||
    record.reference ||
    record.txnReference ||
    '',
  ).trim()
}

function getBranchPaymentModePriority(record = {}) {
  const rawMode = String(record.paymentMode || record.mode || '').trim()
  if (!rawMode) return 0
  if (/^installment(s)?$/i.test(rawMode)) return 1
  return 2
}

function getBranchPaymentHistoryDisplayText(...values) {
  const text = values
    .map((value) => String(value || '').trim())
    .find((value) => value && value !== '-' && value !== 'â€”' && value !== '-')

  return text || ''
}

function getBranchPaymentHistoryInstallmentNumber(record = {}) {
  const label = getBranchPaymentHistoryDisplayText(record.payAgainst, record.description)
  const match = String(label || '').match(/installment\s*(\d+)/i)
  return match ? Number(match[1]) : null
}

function getBranchPaymentHistoryDateKey(record = {}) {
  const rawDate = getBranchLedgerEntryDateRaw(record, '')
  if (!rawDate) return ''

  const parsedDate = new Date(rawDate)
  if (Number.isNaN(parsedDate.getTime())) {
    return normalizeBranchLedgerEntryLabel(rawDate)
  }

  return parsedDate.toISOString().slice(0, 10)
}

function getBranchPaymentHistoryCanonicalKey(record = {}) {
  const studentId = String(record.studentId || '').trim().toLowerCase()
  const installmentNumber = getBranchPaymentHistoryInstallmentNumber(record)
  const label = installmentNumber
    ? `installment-${installmentNumber}`
    : normalizeBranchLedgerEntryLabel(getBranchPaymentHistoryDisplayText(record.payAgainst, record.description, record.referenceType))
  const amount = Math.max(getFirstFiniteNumber(record.amount), 0)

  return [
    studentId,
    label,
    getBranchPaymentHistoryDateKey(record),
    amount,
  ].join('|')
}

function getFirstFiniteNumber(...values) {
  for (const value of values) {
    const numericValue = Number(value)
    if (Number.isFinite(numericValue)) {
      return numericValue
    }
  }

  return 0
}

function getBranchStudentCourseFeeAmount(student = {}) {
  return Math.max(
    getFirstFiniteNumber(
      student.finalFee,
      student.courseAmount,
      student.totalAmount,
      student.afterDiscount,
    ),
    0,
  )
}

function getBranchStudentOpeningBalanceAmount(student = {}) {
  return Math.max(
    getFirstFiniteNumber(
      student.openingBalance,
      student.broughtForward,
      student.balanceBroughtForward,
      student.carryForwardBalance,
      student.carryForwardDue,
      student.previousDue,
      student.pendingCarryForward,
      student.outstandingBalance,
    ),
    0,
  )
}

function getBranchLedgerEntryDateRaw(entry = {}, fallbackDate = getTodayValue()) {
  const candidate = String(
    entry.dateRaw ||
    entry.paymentDateRaw ||
    entry.paymentDate ||
    entry.createdAt ||
    entry.date ||
    fallbackDate ||
    '',
  ).trim()

  return candidate || fallbackDate || ''
}

function getBranchLedgerEntrySortPriority(entry = {}) {
  if (String(entry.entryType || '').trim().toUpperCase() === 'OPENING_BALANCE') {
    return 0
  }

  if (Number(entry.debit || 0) > 0 && Number(entry.credit || 0) <= 0) {
    return 1
  }

  if (Number(entry.credit || 0) > 0 && Number(entry.debit || 0) <= 0) {
    return 2
  }

  return 3
}

function normalizeBranchLedgerEntryLabel(value = '') {
  const text = String(value || '').trim().toLowerCase()
  if (!text) return ''

  return text
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s-]/g, '')
    .trim()
}

function getBranchLedgerDisplayText(...values) {
  const text = values
    .map((value) => String(value || '').trim())
    .find((value) => value && value !== '-' && value !== '—' && value !== '–')

  return text || ''
}

function getBranchLedgerDateKey(value = '') {
  const text = String(value || '').trim()
  if (!text) return ''

  const parsedDate = new Date(text)
  if (Number.isNaN(parsedDate.getTime())) {
    return normalizeBranchLedgerEntryLabel(text)
  }

  return parsedDate.toISOString().slice(0, 10)
}

function getBranchLedgerInstallmentNumber(value = '') {
  const match = String(value || '').match(/installment\s*(\d+)/i)
  return match ? Number(match[1]) : null
}

function getBranchLedgerPaymentKey(record = {}) {
  const amount = Math.max(getFirstFiniteNumber(record.amount), 0)
  const dateKey = getBranchLedgerDateKey(getBranchLedgerEntryDateRaw(record, ''))
  const receiptNumber = String(record.receiptNumber || '').trim().toLowerCase()
  const payAgainst = normalizeBranchLedgerEntryLabel(
    getBranchLedgerDisplayText(record.payAgainst, record.description),
  )
  const installmentNo = getBranchLedgerInstallmentNumber(payAgainst)

  const primaryLabel = installmentNo ? `installment-${installmentNo}` : payAgainst
  return [
    String(record.studentId || record.studentRecordId || record.branchStudentId || '').trim().toLowerCase(),
    primaryLabel,
    dateKey,
    amount,
    installmentNo ? '' : receiptNumber,
  ].join('|')
}

function buildBranchStudentLedgerFallback(student = {}, paymentHistoryRecords = []) {
  const studentId = String(student.studentId || student.id || '').trim()
  const studentName = String(student.studentName || '-').trim()
  const courseName = String(
    student.courseName ||
    student.courseInterested ||
    student.course?.name ||
    '-',
  ).trim()
  const baseDate =
    student.admissionDate ||
    student.createdAt ||
    student.updatedAt ||
    getTodayValue()

  const entries = []
  let sequence = 0

  const pushEntry = (entry = {}) => {
    const debit = Math.max(Number(entry.debit || 0), 0)
    const credit = Math.max(Number(entry.credit || 0), 0)

      entries.push({
        id: String(
          entry.id ||
          `${studentId || 'ledger'}-${entry.referenceType || 'entry'}-${entry.dateRaw || baseDate}-${sequence}`,
        ).trim(),
      studentRecordId: String(entry.studentRecordId || student.id || student.recordId || '').trim(),
      branchId: String(entry.branchId || student.branchId || '').trim(),
      studentId,
      studentName,
      course: courseName,
      description: String(entry.description || '').trim(),
      entryType: String(entry.entryType || (credit > 0 ? 'CREDIT' : 'DEBIT')).trim().toUpperCase(),
      debit,
      credit,
      amount: Number(entry.amount ?? debit ?? credit ?? 0),
      runningBalance: 0,
      studentBalanceAfter: 0,
      paymentMode: String(entry.paymentMode || '').trim(),
      receiptNumber: String(entry.receiptNumber || '').trim(),
      payAgainst: String(entry.payAgainst || '').trim(),
      transactionReference: String(entry.transactionReference || '').trim(),
      notes: String(entry.notes || '').trim(),
      referenceType: String(entry.referenceType || '').trim(),
      referenceId: String(entry.referenceId || '').trim(),
      dateRaw: getBranchLedgerEntryDateRaw(entry, baseDate),
      date: String(entry.date || '').trim(),
      status: String(entry.status || '').trim(),
      entryNo: sequence + 1,
      sequence,
    })

    sequence += 1
  }

  const openingBalance = getBranchStudentOpeningBalanceAmount(student)
  if (openingBalance > 0) {
    pushEntry({
      description: 'Opening Balance',
      debit: openingBalance,
      entryType: 'OPENING_BALANCE',
      referenceType: 'opening-balance',
      dateRaw: baseDate,
      date: baseDate,
    })
  }

  const courseFee = getBranchStudentCourseFeeAmount(student)
  if (courseFee > 0) {
    pushEntry({
      description: 'Course Fee',
      debit: courseFee,
      entryType: 'DEBIT',
      referenceType: 'course-fee',
      dateRaw: baseDate,
      date: baseDate,
    })
  }

  const chargeFields = [
    ['registrationFee', 'Registration Fee'],
    ['registrationFees', 'Registration Fee'],
    ['materialFee', 'Material Fee'],
    ['extraFee', 'Extra Fee'],
    ['lateFee', 'Late Fee'],
    ['admissionFee', 'Admission Fee'],
  ]

  chargeFields.forEach(([field, label]) => {
    const amount = Math.max(getFirstFiniteNumber(student[field]), 0)
    if (amount <= 0) return

    pushEntry({
      description: label,
      debit: amount,
      entryType: 'DEBIT',
      referenceType: field,
      dateRaw: baseDate,
      date: baseDate,
    })
  })

  const knownPaymentKeys = new Set(
    getBranchStudentLookupKeys(student).filter(Boolean),
  )

  const paymentRecordsByKey = new Map()

  paymentHistoryRecords
    .filter((record = {}) => {
      const recordKeys = [
        record.studentId,
        record.studentRecordId,
        record.branchStudentId,
      ]
        .map((value) => String(value || '').trim().toLowerCase())
        .filter(Boolean)

      return recordKeys.some((recordKey) => knownPaymentKeys.has(recordKey))
    })
    .forEach((record = {}) => {
      const amount = Math.max(getFirstFiniteNumber(record.amount), 0)
      if (amount <= 0) return

      const key = getBranchLedgerPaymentKey(record)
      const candidate = {
        id: String(record.id || record.receiptNumber || '').trim(),
        description: getBranchLedgerDisplayText(record.payAgainst, record.description) || 'Payment',
        credit: amount,
        entryType: 'CREDIT',
        referenceType: 'payment',
        referenceId: String(record.id || record.receiptNumber || '').trim(),
        paymentMode: String(record.paymentMode || record.mode || '').trim(),
        receiptNumber: getBranchPaymentReceiptNumber(record),
        payAgainst: String(record.payAgainst || '').trim(),
        transactionReference: String(record.transactionReference || '').trim(),
        notes: String(record.notes || '').trim(),
        dateRaw: getBranchLedgerEntryDateRaw(record, baseDate),
        date: String(record.date || '').trim(),
      }

      const existing = paymentRecordsByKey.get(key)
      if (!existing || getBranchPaymentModePriority(candidate) >= getBranchPaymentModePriority(existing)) {
        paymentRecordsByKey.set(key, candidate)
      }
    })

  paymentRecordsByKey.forEach((record) => {
    pushEntry(record)
  })

  entries.sort((left, right) => {
    const leftTime = new Date(left.dateRaw || baseDate).getTime()
    const rightTime = new Date(right.dateRaw || baseDate).getTime()

    if (leftTime !== rightTime) {
      return leftTime - rightTime
    }

    const priorityDelta = getBranchLedgerEntrySortPriority(left) - getBranchLedgerEntrySortPriority(right)
    if (priorityDelta !== 0) {
      return priorityDelta
    }

    return left.sequence - right.sequence
  })

  let runningBalance = 0
  let totalDebit = 0
  let totalCredit = 0

  const normalizedEntries = entries.map((entry, index) => {
    totalDebit += Number(entry.debit || 0)
    totalCredit += Number(entry.credit || 0)
    runningBalance += Number(entry.debit || 0) - Number(entry.credit || 0)

    return {
      ...entry,
      entryNo: index + 1,
      runningBalance,
      studentBalanceAfter: runningBalance,
    }
  })

  return {
    entries: normalizedEntries,
    summary: {
      totalDebit,
      totalCredit,
      outstandingBalance: runningBalance,
      entryCount: normalizedEntries.length,
      paymentCount: normalizedEntries.filter((entry) => Number(entry.credit || 0) > 0).length,
      studentCount: studentId ? 1 : 0,
    },
  }
}

function formatStudentDate(value) {
  const text = String(value || '').trim()
  if (!text) return '-'
  const date = new Date(`${text}T00:00:00`)
  if (Number.isNaN(date.getTime())) return text
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

function formatExternalUrl(value) {
  const text = String(value || '').trim()
  if (!text) return ''
  if (/^https?:\/\//i.test(text)) return text
  return `https://${text}`
}

function normalizeLookupText(value = '') {
  return String(value || '').trim().toLowerCase()
}

function findCountryMatch(countries = [], student = {}) {
  const countryCode = normalizeLookupText(student.countryCode)
  const countryName = normalizeLookupText(student.country)

  return countries.find((country) =>
    normalizeLookupText(country.iso2) === countryCode ||
    normalizeLookupText(country.name) === countryName ||
    (countryCode === 'in' && normalizeLookupText(country.name) === 'india')
  ) || null
}

function findStateMatch(states = [], student = {}) {
  const stateCode = normalizeLookupText(student.stateCode)
  const stateName = normalizeLookupText(student.state)

  return states.find((state) =>
    normalizeLookupText(state.iso2) === stateCode ||
    normalizeLookupText(state.name) === stateName ||
    (stateCode === 'tn' && normalizeLookupText(state.name) === 'tamil nadu')
  ) || null
}

function findCityMatch(cities = [], student = {}) {
  const cityName = normalizeLookupText(student.city)
  return cities.find((city) => normalizeLookupText(city.name) === cityName) || null
}

async function resolveStudentLocationForm(student = {}) {
  const resolved = { ...student }

  try {
    const countries = await getCountries()
    const matchedCountry = findCountryMatch(countries, resolved) || countries.find((country) => normalizeLookupText(country.iso2) === 'in') || null
    if (matchedCountry) {
      resolved.countryCode = matchedCountry.iso2 || resolved.countryCode || ''
      resolved.country = matchedCountry.name || resolved.country || ''
    }

    if (resolved.countryCode) {
      const states = await getStatesOfCountry(resolved.countryCode)
      const matchedState = findStateMatch(states, resolved) || states.find((state) => normalizeLookupText(state.iso2) === 'tn') || null
      if (matchedState) {
        resolved.stateCode = matchedState.iso2 || resolved.stateCode || ''
        resolved.state = matchedState.name || resolved.state || ''
      }

      if (resolved.stateCode) {
        const cities = await getCitiesOfState(resolved.countryCode, resolved.stateCode)
        const matchedCity = findCityMatch(cities, resolved)
        if (matchedCity) {
          resolved.city = matchedCity.name || resolved.city || ''
        }
      }
    }
  } catch {
    // Fall back to whatever was already in the form.
  }

  return resolved
}

function normalizeBranchStudentCourseAmount(course = {}) {
  const afterDiscount = String(course?.afterDiscount || '').trim()
  if (afterDiscount) return afterDiscount

  const actualFees = Number(course?.actualFees || 0)
  const registrationFees = Number(course?.registrationFees || 0)
  const discount = Number(course?.discount || 0)

  if ([actualFees, registrationFees, discount].some((value) => Number.isNaN(value))) {
    return ''
  }

  return String(Math.max(actualFees + registrationFees - discount, 0))
}

function normalizeBranchStudentCourseFacultyOptions(course = {}) {
  return Array.isArray(course?.assignedFaculty)
    ? course.assignedFaculty
      .map((faculty) => {
        const id = String(faculty?.id || faculty?.facultyId || faculty?.facultyUserId || '').trim()
        const name = String(faculty?.name || faculty?.facultyName || '').trim()

        if (!id && !name) return null

        return {
          id: id || name,
          name: name || id,
        }
      })
      .filter(Boolean)
    : []
}

function getBranchDashboardSectionFromPath(pathname = '', search = '') {
  if (/\/branch-dashboard\/students\/[^/]+\/calendar\/?$/.test(pathname)) return 'student-calendar'
  if (pathname.endsWith('/notifications')) return 'notifications'
  if (/\/branch-dashboard\/faculty-skills(?:\/[^/]+)?\/?$/.test(pathname)) return 'faculty-skills'

  const params = new URLSearchParams(search)
  const section = String(params.get('section') || '').trim().toLowerCase()

  if (section === 'notifications') return 'notifications'
  if (section === 'lead-management') return 'lead-management'
  if (section === 'sales-crm-admissions' || section === 'sales-crm-admitted-students' || section === 'admissions') return 'admissions'
  if (section === 'sales-admin-directory') return 'sales-admin-directory'
  if (section === 'sales-admin') return 'sales-admin'
  if (section === 'sales-crm-reports') return 'sales-crm-reports'
  if (section === 'branch-reports') return 'branch-reports'
  if (section === 'calendar') return 'calendar'
  if (section === 'reports') return 'branch-reports'
  if (section === 'institute-leave') return 'institute-leave'
  if (section === 'faculty-leave') return 'faculty-leave'
  if (section === 'sales-admin-leave-requests') return 'sales-admin-leave-requests'
  if (section === 'progress-notifications') return 'progress-notifications'
  if (section === 'faculty-edit-requests') return 'faculty-edit-requests'
  if (section === 'discontinuations') return 'discontinuations'
  if (section === 'students') return 'students'
  if (section === 'completed-students') return 'completed-students'
  if (section === 'courses') return 'courses'
  if (section === 'course-import') return 'course-import'
  if (section === 'installments') return 'installments'
  if (section === 'faculty') return 'faculty'
  if (section === 'sales-crm') return 'sales-crm'
  if (section === 'sales-crm-admissions' || section === 'sales-crm-admitted-students' || section === 'admissions') return 'admissions'
  if (section === 'sales-admin-directory') return 'sales-admin-directory'
  if (section === 'sales-admin') return 'sales-admin'
  if (section === 'batches') return 'batches'
  if (section === 'payments') return 'payments'
  if (section === 'profile') return 'profile'
  if (section === 'exams-results') return 'exams-results'
  if (section === 'academic-tests') return 'academic-tests'
  if (section === 'academic-test-reports') return 'academic-tests'
  if (section === 'helpdesk' || section === 'helpdesk-tickets' || section === 'helpdesk-knowledge-base' || section === 'helpdesk-contact-support') return section
  if (section === 'settings') return 'settings'

  return ''
}

function BranchDashboardSection({ title, description, actions, children }) {
  return (
    <section className="branch-dashboard-section">
      <div className="branch-dashboard-section-heading">
        <div className="branch-dashboard-section-heading-copy">
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        {actions ? <div className="branch-dashboard-section-heading-actions">{actions}</div> : null}
      </div>
      {children}
    </section>
  )
}

function getNotificationDetailEntries(notification = {}) {
  const source = notification || {}
  const kind = String(source.kind || '').toLowerCase()
  const message = String(source.message || '')
  const parsedMessageDetails = message
    .split(/\r?\n|\s+(?=[A-Za-z][A-Za-z ]{1,24}:)/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = part.match(/^([^:]{2,30}):\s*(.+)$/)
      return match ? [match[1].trim(), match[2].trim()] : null
    })
    .filter(Boolean)
  const entries = []
  const add = (label, value) => {
    const text = String(value || '').trim()
    if (text && !entries.some(([existingLabel]) => existingLabel === label)) entries.push([label, text])
  }

  const isLeave = kind.includes('leave')
  const isPayment = kind.includes('payment') || kind.includes('paid') || kind.includes('installment')
  const isFollowUp = kind.includes('follow-up') || kind.includes('followup')

  if (isFollowUp) {
    add('Lead name', source.leadName || source.studentName)
    add('Lead ID', source.leadId || parsedMessageDetails.find(([label]) => /lead id/i.test(label))?.[1])
    const followUpDetails = source.followUpDetails || source.requestDescription || source.summary
    const cleanedFollowUpDetails = String(followUpDetails || '').replace(/^LEAD_FOLLOW_UP_DAILY:/i, '').trim()
    const isInternalFollowUpReference = /^[^:\s]+:\d{4}-\d{2}-\d{2}$/.test(cleanedFollowUpDetails)
    if (!isInternalFollowUpReference) add('Follow-up details', cleanedFollowUpDetails)
  } else if (isLeave) {
    add('Faculty / employee', source.facultyName || source.recipientLabel)
    add('Leave details', source.leaveDetails || source.requestDescription || source.requestReason)
    add('Leave dates', source.leaveStartDate && source.leaveEndDate
      ? `${source.leaveStartDate} – ${source.leaveEndDate}`
      : source.leaveStartDate || source.leaveEndDate)
    add('Leave type', source.leaveType)
  } else if (isPayment) {
    add('Student name', source.studentName || source.leadName)
    add('Student ID', source.studentId)
    add('Payment amount', source.paymentAmount)
    add('Payment status', source.paymentStatus || source.statusLabel)
    add('Payment details', source.paymentDetails || source.summary)
  } else {
    add('Associated details', source.summary || source.requestDescription || source.requestReason || source.requestTitle)
    add('Faculty / employee', source.facultyName)
    add('Student', source.studentName)
    add('Student ID', source.studentId)
    add('Course', source.courseName)
    add('Status', source.statusLabel || source.requestStatus)
  }

  if (!entries.length && parsedMessageDetails.length) {
    parsedMessageDetails
      .filter(([label]) => !(isFollowUp && /^stage$/i.test(label)))
      .forEach(([label, value]) => add(label, value))
  }
  return entries
}

function BranchNotificationDetailsModal({ notification, onClose }) {
  const details = getNotificationDetailEntries(notification)

  useEffect(() => {
    if (!notification) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [notification, onClose])

  if (!notification) return null

  return createPortal(
    <div className="branch-notification-modal-backdrop" role="presentation">
      <section className="branch-notification-modal" role="dialog" aria-modal="true" aria-labelledby="branch-notification-modal-title">
        <div className="branch-notification-modal-header">
          <div>
            <p className="eyebrow">Notification details</p>
            <h2 id="branch-notification-modal-title">{notification.title || 'Notification'}</h2>
          </div>
          <button type="button" className="branch-notification-modal-close" onClick={onClose} aria-label="Close notification details">
            <X size={18} strokeWidth={2.2} />
          </button>
        </div>
        {details.length ? (
          <div className="branch-notification-modal-details">
            {details.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
          </div>
        ) : null}
        <div className="branch-notification-modal-message">
          <span>Notification message</span>
          <p>{notification.message || 'No additional message available.'}</p>
        </div>
        <button type="button" className="branch-notification-modal-action" onClick={onClose}>Close</button>
      </section>
    </div>,
    document.body,
  )
}

function BranchNotificationGroup({
  label,
  items,
  onView,
  onAcceptRequest,
  onRejectRequest,
  onReviewDiscontinuation,
  processingNotification = { id: '', action: '' },
  showDetails = false,
}) {
  const visibleItems = []
  const seenItems = new Set()
  for (const item of items || []) {
    const contentKey = [
      String(item?.title || '').trim().toLowerCase(),
    ].join('|')
    if (seenItems.has(contentKey)) continue
    seenItems.add(contentKey)
    visibleItems.push(item)
  }
  return (
    <section className="notifications-group">
      <p className="notifications-group-label">{label}</p>
      <div className="notifications-group-list">
        {visibleItems.map((item, index) => {
          const Icon = item.icon
          const isCourseEditRequest =
            item.kind === 'branch-course-edit-request' || item.kind === 'course-edit-request'
          const isAdmissionApprovalRequest = item.kind === 'sales-crm-admission-approval-request'
          const isRespondableRequest = isCourseEditRequest || isAdmissionApprovalRequest
          const requestStatus = String(item.requestStatus || '').trim().toLowerCase()
          const isAcceptedRequest = isRespondableRequest && requestStatus === 'accepted'
          const isRejectedRequest = isRespondableRequest && requestStatus === 'rejected'
          const isPendingRequest = isRespondableRequest && requestStatus === 'pending'
          const notificationId = String(item.id || item.requestId || '').trim()
          const isProcessing = processingNotification.id === notificationId
          const isProgressNotification = String(item.kind || '').includes('progress-status')
          const isDiscontinuationRequest = item.kind === 'student-discontinuation'
          const isPendingDiscontinuation = isDiscontinuationRequest && requestStatus === 'pending'
          const motivationDescription = String(item.requestDescription || '')
          const isMotivationFollowUp = item.kind === 'student-motivation' && (motivationDescription.startsWith('MOTIVATION_FOLLOW_UP:') || motivationDescription.startsWith('MOTIVATION_CONTINUE_ABSENT:'))
          const isPendingMotivation = isMotivationFollowUp && (!requestStatus || requestStatus === 'pending')

          return (
            <article
              key={`${label}-${item.id || item.title}-${item.time}-${index}`}
              className={showDetails ? '' : `notifications-item ${item.unread ? 'is-unread' : ''}`.trim()}
              role="button"
              tabIndex={0}
              onClick={() => onView?.(item)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onView?.(item)
                }
              }}
              style={
                showDetails
                  ? {
                      display: 'block',
                      width: '100%',
                      padding: '18px 20px',
                      border: '1px solid #e2e8f0',
                      borderRadius: '18px',
                      background: item.unread ? '#f5fbf7' : '#ffffff',
                      boxShadow: '0 1px 0 rgba(15, 23, 42, 0.03)',
                      cursor: 'pointer',
                      boxSizing: 'border-box',
                    }
                  : undefined
              }
            >
              {showDetails ? (
                <>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '14px',
                      minWidth: 0,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '14px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flex: '0 0 auto',
                        background:
                          item.tone === 'green'
                            ? '#e8f9ee'
                            : item.tone === 'amber'
                              ? '#fff7e6'
                              : item.tone === 'red'
                                ? '#fff1f2'
                                : '#eef4ff',
                        color:
                          item.tone === 'green'
                            ? '#16a34a'
                            : item.tone === 'amber'
                              ? '#d97706'
                              : item.tone === 'red'
                                ? '#e11d48'
                                : '#2563eb',
                      }}
                    >
                      <Icon size={18} strokeWidth={2.2} aria-hidden="true" focusable="false" />
                    </span>

                    <div style={{ minWidth: 0, flex: '1 1 auto', display: 'grid', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                        <div style={{ minWidth: 0, flex: '1 1 auto' }}>
                          <h3 style={{ margin: 0, color: '#0f172a', fontSize: '1.02rem', lineHeight: 1.25, fontWeight: 800 }}>
                            {item.title}
                          </h3>
                          <p style={{ margin: '6px 0 0', color: '#475569', fontSize: '0.95rem', lineHeight: 1.45, whiteSpace: 'pre-line' }}>
                            {item.message}
                          </p>
                        </div>
                        <small style={{ flex: '0 0 auto', whiteSpace: 'nowrap', color: '#94a3b8', fontWeight: 700 }}>
                          {item.time}
                        </small>
                      </div>

                      {isProgressNotification ? (
                        <div
                          style={{
                            display: 'grid',
                            gap: '6px',
                            padding: '12px 14px',
                            borderRadius: '14px',
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            color: '#0f172a',
                            fontSize: '0.92rem',
                            lineHeight: 1.45,
                          }}
                        >
                          <p style={{ margin: 0 }}><strong>Student ID:</strong> {item.studentId || '-'}</p>
                          <p style={{ margin: 0 }}><strong>Student Name:</strong> {item.studentName || '-'}</p>
                          <p style={{ margin: 0 }}><strong>Course Progress:</strong> {item.courseProgress ? `${item.courseProgress}%` : '-'}</p>
                          <p style={{ margin: 0 }}><strong>Paid Progress:</strong> {item.paidProgress ? `${item.paidProgress}%` : '-'}</p>
                          <p style={{ margin: 0 }}><strong>Status:</strong> {item.statusLabel || '-'}</p>
                          <p style={{ margin: 0 }}><strong>Summary:</strong> {item.summary || item.message}</p>
                        </div>
                      ) : null}

                      {isRespondableRequest && (item.requestTitle || item.requestReason || (item.requestDescription && !isAdmissionApprovalRequest)) ? (
                        <div
                          style={{
                            display: 'grid',
                            gap: '6px',
                            padding: '12px 14px',
                            borderRadius: '14px',
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            color: '#0f172a',
                            fontSize: '0.92rem',
                            lineHeight: 1.45,
                          }}
                        >
                          {item.requestTitle ? <p style={{ margin: 0 }}><strong>Title:</strong> {item.requestTitle}</p> : null}
                          {item.requestReason ? <p style={{ margin: 0 }}><strong>Reason:</strong> {item.requestReason}</p> : null}
                          {item.requestDescription && !isAdmissionApprovalRequest ? <p style={{ margin: 0 }}><strong>Description:</strong> {item.requestDescription}</p> : null}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: '12px',
                      marginTop: '14px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {isPendingDiscontinuation || isPendingMotivation ? (
                        <button
                          type="button"
                          className="notifications-item-view-button"
                          disabled={isProcessing}
                          onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            onReviewDiscontinuation?.(item, 'DISCONTINUE')
                          }}
                        >
                          Contact Outcome
                        </button>
                      ) : isPendingRequest ? (
                        (
                          <>
                              <button
                                type="button"
                                className="notifications-item-view-button is-danger"
                                disabled={isProcessing}
                              onClick={(e) => {
                                e.preventDefault()
                                e.stopPropagation()
                                onRejectRequest?.(item)
                              }}
                            >
                              {isProcessing && processingNotification.action === 'reject' ? 'Rejecting...' : 'Reject'}
                            </button>
                              <button
                                type="button"
                                className="notifications-item-view-button"
                                disabled={isProcessing}
                              onClick={(e) => {
                                e.preventDefault()
                                e.stopPropagation()
                                onAcceptRequest?.(item)
                              }}
                            >
                              {isProcessing && processingNotification.action === 'accept' ? 'Accepting...' : 'Accept'}
                            </button>
                          </>
                        )
                      ) : (
                        <button
                          type="button"
                          className="notifications-item-view-button"
                          onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            onView?.(item)
                          }}
                        >
                          View
                        </button>
                      )}
                    </div>

                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: '30px',
                        padding: '0 12px',
                        borderRadius: '999px',
                        background:
                          item.tone === 'green'
                            ? '#dcfce7'
                            : item.tone === 'amber'
                              ? '#fef3c7'
                              : item.tone === 'red'
                                ? '#fee2e2'
                                : '#dbeafe',
                        color:
                          item.tone === 'green'
                            ? '#15803d'
                            : item.tone === 'amber'
                              ? '#b45309'
                              : item.tone === 'red'
                                ? '#b91c1c'
                                : '#1d4ed8',
                        fontSize: '0.84rem',
                        fontWeight: 800,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.statusLabel || item.categoryLabel || item.actionLabel || 'View'}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <span className={`notifications-item-icon tone-${item.tone}`} aria-hidden="true">
                    <Icon size={18} strokeWidth={2.2} aria-hidden="true" focusable="false" />
                  </span>

                  <div className="notifications-item-copy">
                    <div className="notifications-item-title-row">
                      <h3>{item.title}</h3>
                      <small>{item.time}</small>
                    </div>
                    <p style={{ whiteSpace: 'pre-line' }}>{item.message}</p>
                  </div>

                  <div className="notifications-item-meta">
                    <span className={`notifications-item-chip tone-${item.tone}`}>
                      {isAcceptedRequest
                        ? 'Accepted'
                        : isRejectedRequest
                          ? 'Rejected'
                          : isPendingRequest
                            ? 'Pending'
                            : item.categoryLabel || item.actionLabel || 'View'}
                    </span>
                    {isPendingDiscontinuation || isPendingMotivation ? (
                      <button
                        type="button"
                        className="notifications-item-view-button"
                        disabled={isProcessing}
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          onReviewDiscontinuation?.(item, 'DISCONTINUE')
                        }}
                      >
                        Contact Outcome
                      </button>
                    ) : isPendingRequest ? (
                      isAcceptedRequest || isRejectedRequest ? (
                        null
                      ) : (
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            className="notifications-item-view-button is-danger"
                            disabled={isProcessing}
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              onRejectRequest?.(item)
                            }}
                          >
                            {isProcessing && processingNotification.action === 'reject' ? 'Rejecting...' : 'Reject'}
                          </button>
                          <button
                            type="button"
                            className="notifications-item-view-button"
                            disabled={isProcessing}
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              onAcceptRequest?.(item)
                            }}
                          >
                            {isProcessing && processingNotification.action === 'accept' ? 'Accepting...' : 'Accept'}
                          </button>
                        </div>
                      )
                    ) : (
                      <button
                        type="button"
                        className="notifications-item-view-button"
                        disabled={isProcessing}
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          onView?.(item)
                        }}
                      >
                        {isProcessing && processingNotification.action === 'view' ? 'Loading...' : 'View'}
                      </button>
                    )}
                  </div>
                </>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}

function Field({ label, hint, error, children, required = false, className = '', as = 'label' }) {
  const FieldWrapper = as

  return (
    <FieldWrapper className={`course-field ${className}`.trim()}>
      <div className="course-field-label">
        {label}
        {required ? <b>*</b> : null}
      </div>
      {children}
      {hint ? <small>{hint}</small> : null}
      {error ? <small className="course-field-error">{error}</small> : null}
    </FieldWrapper>
  )
}

function CourseFieldInfoTooltip({ label, description }) {
  const [isPinnedOpen, setIsPinnedOpen] = useState(false)
  const triggerRef = useRef(null)
  const isOpen = isPinnedOpen

  useEffect(() => {
    if (!isPinnedOpen) return undefined

    const handlePointerDown = (event) => {
      if (triggerRef.current?.contains(event.target)) return
      setIsPinnedOpen(false)
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsPinnedOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isPinnedOpen])

  return (
    <span
      ref={triggerRef}
      className={`course-field-info-trigger-wrap ${isOpen ? 'is-open' : ''}`}
    >
      <button
        type="button"
        className="course-field-info-trigger"
        aria-label={label}
        aria-expanded={isOpen}
        onClick={() => setIsPinnedOpen((current) => !current)}
      >
        <BadgeInfo size={16} strokeWidth={2.3} aria-hidden="true" focusable="false" />
      </button>
      <span className="course-field-info-tooltip" role="tooltip">
        <span>{description}</span>
      </span>
    </span>
  )
}

const BRANCH_COURSES_PER_PAGE = 5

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
      <CircleUserRound size={34} strokeWidth={1.9} />
      <span className="super-admin-sidebar-user-status" />
    </span>
  )
}

function buildFallbackBranchProfile(user, session) {
  return {
    branchName: 'Branch Dashboard',
    branchAdminName: user?.name || 'Branch Admin',
    branchEmail: String(user?.email || session?.user?.email || '').trim().toLowerCase() || 'branch@example.com',
    branchAddress: 'Assigned location',
    mustResetPassword: Boolean(user?.mustResetPassword || session?.user?.mustResetPassword),
  }
}

const formatBranchCourseAmount = formatBranchCourseMoney
const COURSE_CODE_PREFIX = 'CIS-'
const COURSE_DRAFT_STORAGE_PREFIX = 'branch-course-draft:'
const BRANCH_SIDEBAR_COLLAPSED_STORAGE_KEY = 'branch-admin-sidebar-collapsed'
const COURSE_BASIC_FIELDS = [
  'courseCode',
  'courseType',
  'name',
  'mode',
  'duration',
  'hours',
  'actualFees',
  'registrationFees',
  'discount',
  'academicTestCount',
  'status',
]

function createCourseNodeId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`
}

function createBranchCourseSubmodel(submodelIndex = 1, name = '') {
  return {
    id: createCourseNodeId('submodel'),
    name: String(name || '').trim(),
  }
}

function createBranchCourseModel(modelIndex = 1, name = '', submodels = []) {
  return {
    id: createCourseNodeId('model'),
    name: String(name || '').trim(),
    submodels: Array.isArray(submodels) ? submodels : [],
  }
}

function createBranchInstallmentAmounts(count = 3, value = '') {
  const safeCount = Math.max(1, Number(count) || 1)
  return Array.from({ length: safeCount }, () => String(value || '').trim())
}

function buildStudentInstallmentAmounts(totalFee = 0, count = 3) {
  const safeCount = Math.max(1, Number(count) || 1)
  const safeTotal = Math.max(0, Math.round(Number(totalFee) || 0))
  if (safeCount === 1) {
    return [String(safeTotal)]
  }

  const averageAmount = safeTotal / safeCount
  let roundedInstallmentAmount = Math.round(averageAmount / 1000) * 1000
  while (roundedInstallmentAmount > 0 && roundedInstallmentAmount * (safeCount - 1) > safeTotal) {
    roundedInstallmentAmount -= 1000
  }
  const previousInstallmentsTotal = roundedInstallmentAmount * (safeCount - 1)
  const finalInstallmentAmount = Math.max(safeTotal - previousInstallmentsTotal, 0)

  return [
    ...Array.from({ length: safeCount - 1 }, () => String(roundedInstallmentAmount)),
    String(finalInstallmentAmount),
  ]
}

function normalizeBranchInstallmentTemplate(template = {}, fallback = {}) {
  const safeTemplate = template && typeof template === 'object' ? template : {}
  const safeFallback = fallback && typeof fallback === 'object' ? fallback : {}
  const rawInstallments = Array.isArray(safeTemplate.installments)
    ? safeTemplate.installments
    : Array.isArray(safeTemplate.installmentAmounts)
      ? safeTemplate.installmentAmounts
      : Array.isArray(safeFallback.installments)
        ? safeFallback.installments
        : []
  const installmentCount = Math.max(
    1,
    Number(safeTemplate.installmentCount || safeFallback.installmentCount || rawInstallments.length || 3) || 3,
  )

  const installments = rawInstallments.length
    ? rawInstallments.map((value) => String(value ?? '').trim())
    : createBranchInstallmentAmounts(installmentCount)

  while (installments.length < installmentCount) {
    installments.push('')
  }

  return {
    templateName: String(safeTemplate.templateName || safeTemplate.planName || safeFallback.templateName || 'Standard Installment Plan').trim(),
    installmentCount: String(installmentCount),
    installments: installments.slice(0, installmentCount),
    dueRule: String(safeTemplate.dueRule || safeFallback.dueRule || 'Admission').trim(),
    allowCustomization:
      typeof safeTemplate.allowCustomization === 'boolean'
        ? safeTemplate.allowCustomization
        : typeof safeFallback.allowCustomization === 'boolean'
          ? safeFallback.allowCustomization
          : true,
    status: String(safeTemplate.status || safeFallback.status || 'Active').trim(),
  }
}

function normalizeBranchInstallmentAmountList(amounts = [], count = 3) {
  const safeCount = Math.max(1, Number(count) || 1)
  const nextAmounts = Array.isArray(amounts)
    ? amounts.map((value) => String(value ?? '').trim())
    : []

  while (nextAmounts.length < safeCount) {
    nextAmounts.push('')
  }

  return nextAmounts.slice(0, safeCount)
}

function getBranchInstallmentAmountTotal(amounts = []) {
  return (Array.isArray(amounts) ? amounts : [])
    .map((value) => Number(String(value || '').trim()))
    .filter((value) => Number.isFinite(value))
    .reduce((total, value) => total + value, 0)
}

const BRANCH_PAYMENT_PLAN_CUSTOM_VALUE = '__custom__'

function normalizeBranchCoursePaymentPlanSelection(selection = {}, fallback = {}) {
  const safeSelection = selection && typeof selection === 'object' ? selection : {}
  const safeFallback = fallback && typeof fallback === 'object' ? fallback : {}
  const type = String(safeSelection.type || safeSelection.planType || safeFallback.type || 'template').trim().toLowerCase()
  const templateId = String(safeSelection.templateId || safeSelection.id || safeFallback.templateId || '').trim()
  const rawInstallmentCount = String(safeSelection.installmentCount ?? safeSelection.count ?? safeFallback.installmentCount ?? safeFallback.count ?? '').trim()
  const installmentCount = Math.max(
    1,
    Number(rawInstallmentCount || 1) || 1,
  )
  const installments = normalizeBranchInstallmentAmountList(
    Array.isArray(safeSelection.installments)
      ? safeSelection.installments
      : Array.isArray(safeFallback.installments)
        ? safeFallback.installments
        : [],
    installmentCount,
  )

  return {
    id: String(safeSelection.id || templateId || (type === 'custom' ? BRANCH_PAYMENT_PLAN_CUSTOM_VALUE : createCourseNodeId('payment-plan'))).trim(),
    type: type === 'custom' ? 'custom' : 'template',
    templateId: type === 'custom' ? BRANCH_PAYMENT_PLAN_CUSTOM_VALUE : templateId,
    templateName: String(safeSelection.templateName || safeSelection.planName || safeFallback.templateName || (type === 'custom' ? 'Custom' : 'Payment Plan')).trim(),
    installmentCount: type === 'custom' && !rawInstallmentCount ? '' : String(installmentCount),
    installments,
    dueRule: String(safeSelection.dueRule || safeFallback.dueRule || 'Admission').trim(),
    allowCustomization:
      typeof safeSelection.allowCustomization === 'boolean'
        ? safeSelection.allowCustomization
        : typeof safeFallback.allowCustomization === 'boolean'
          ? safeFallback.allowCustomization
          : true,
    status: String(safeSelection.status || safeFallback.status || 'Active').trim(),
  }
}

function normalizeBranchCoursePaymentPlanSelections(plans = [], fallbackPlans = []) {
  const primaryPlans = Array.isArray(plans) ? plans : []
  const fallback = Array.isArray(fallbackPlans) ? fallbackPlans : []
  const sourcePlans = primaryPlans.length ? primaryPlans : fallback

  const seenTemplateCounts = new Set()
  return sourcePlans.map((plan, index) => {
    const normalizedPlan = normalizeBranchCoursePaymentPlanSelection(plan, {
      id: plan?.id || `payment-plan-${index + 1}`,
      templateId: plan?.templateId || plan?.id || '',
      templateName: plan?.templateName || plan?.planName || '',
      installmentCount: plan?.installmentCount ?? plan?.count ?? '',
      installments: Array.isArray(plan?.installments) ? plan.installments : [],
      type: String(plan?.type || plan?.planType || '').trim().toLowerCase() === 'custom' ? 'custom' : 'template',
      dueRule: plan?.dueRule || 'Admission',
      allowCustomization: plan?.allowCustomization,
      status: plan?.status || 'Active',
    })

    if (normalizedPlan.type === 'template') {
      const planKey = normalizedPlan.templateId || normalizedPlan.id || normalizedPlan.templateName
      if (seenTemplateCounts.has(planKey)) return null
      seenTemplateCounts.add(planKey)
    }

    return normalizedPlan
  }).filter(Boolean)
}


function getBranchCoursePaymentPlanInstallmentCount(plan = {}) {
  if (String(plan?.type || '').trim().toLowerCase() === 'custom' && !String(plan?.installmentCount || '').trim()) {
    return 0
  }
  return Math.max(1, Number(plan?.installmentCount || 0) || 1)
}

function buildBranchCoursePaymentPlanPayloadSelections(plans = []) {
  return normalizeBranchCoursePaymentPlanSelections(plans).map((plan, index) => ({
    id: plan.id || 'payment-plan-' + (index + 1), type: plan.type, templateId: plan.templateId,
    templateName: plan.templateName, installmentCount: String(getBranchCoursePaymentPlanInstallmentCount(plan)),
    dueRule: plan.dueRule, allowCustomization: plan.allowCustomization, status: plan.status,
  }))
}

function buildBranchCourseInstallmentTemplateFromPaymentPlan(plan = {}) {
  return { templateName: plan.templateName, installmentCount: String(getBranchCoursePaymentPlanInstallmentCount(plan)),
    dueRule: plan.dueRule || 'Admission', allowCustomization: Boolean(plan.allowCustomization ?? true), status: plan.status || 'Active' }
}

function buildBranchCoursePaymentPlanSelectionsFromRecord(course = {}, fallbackTemplates = []) {
  const paymentPlans = Array.isArray(course.paymentPlans)
    ? course.paymentPlans
    : Array.isArray(course.paymentPlanSelections)
      ? course.paymentPlanSelections
      : Array.isArray(course.installmentPlans)
        ? course.installmentPlans
        : []

  if (paymentPlans.length) {
    return normalizeBranchCoursePaymentPlanSelections(paymentPlans)
  }

  const installmentTemplate = course.installmentTemplate || course.branchInstallmentTemplate || null
  if (installmentTemplate) {
    const normalizedTemplate = normalizeBranchInstallmentTemplate(installmentTemplate)
    const rawTemplateId = String(installmentTemplate?.id || installmentTemplate?.templateId || installmentTemplate?.branchInstallmentTemplateId || '').trim()
    const matchedTemplate = Array.isArray(fallbackTemplates)
      ? fallbackTemplates.find((template) => String(template.id || '').trim() === rawTemplateId)
      : null

    return [
      normalizeBranchCoursePaymentPlanSelection({
        id: matchedTemplate?.id || rawTemplateId || BRANCH_PAYMENT_PLAN_CUSTOM_VALUE,
        type: String(normalizedTemplate.templateName || '').trim().toLowerCase() === 'custom' ? 'custom' : 'template',
        templateId: rawTemplateId || matchedTemplate?.id || '',
        templateName: normalizedTemplate.templateName || matchedTemplate?.templateName || 'Payment Plan',
        installmentCount: normalizedTemplate.installmentCount || 1,
        installments: normalizedTemplate.installments || [],
        dueRule: normalizedTemplate.dueRule || 'Admission',
        allowCustomization: normalizedTemplate.allowCustomization,
        status: normalizedTemplate.status || 'Active',
      }),
    ]
  }

  return []
}



function normalizeBranchCourseSubmodels(submodels = [], modelIndex = 0) {
  const items = Array.isArray(submodels) ? submodels : []

  return items.map((submodel, submodelIndex) => ({
    id: String(submodel?.id || createCourseNodeId(`submodel-${modelIndex + 1}`)),
    percentage: submodel?.percentage ?? null,
    name: String(submodel?.name || submodel?.title || submodel?.submoduleName || '').trim(),
  }))
}

function getBranchCourseSubmodelSource(model = {}) {
  return model?.submodels || model?.subModels || model?.submodules || model?.subModules || []
}

function normalizeBranchCourseModels(models = []) {
  const items = Array.isArray(models) ? models : []

  return items.map((model, modelIndex) => ({
    id: String(model?.id || createCourseNodeId(`model-${modelIndex + 1}`)),
    percentage: model?.percentage ?? null,
    name: String(model?.name || model?.title || model?.moduleName || model?.moduleTitle || '').trim(),
    submodels: normalizeBranchCourseSubmodels(getBranchCourseSubmodelSource(model), modelIndex),
  }))
}

function buildBranchCourseModelPayload(models = []) {
  return normalizeBranchCourseModels(models).map((model) => ({
    id: model.id, name: model.name,
    submodels: model.submodels.map((submodel) => ({ id: submodel.id, name: submodel.name })),
  }))
}

function getBranchCourseFinalFeeValue(form = {}) {
  const actualFees = Number(form.actualFees || 0)
  const registrationFees = Number(form.registrationFees || 0)
  const discount = Number(form.discount || 0)

  if ([actualFees, registrationFees, discount].some((value) => Number.isNaN(value))) {
    return 0
  }

  return Math.max(actualFees + registrationFees - discount, 0)
}

function buildBranchCourseHierarchySummary(models = [], calculated = null) {
  return normalizeBranchCourseModels(models).map((model, index) => ({
    ...model, percentage: calculated?.[index]?.percentage ?? model.percentage,
    submodels: model.submodels.map((submodel, childIndex) => ({
      ...submodel, percentage: calculated?.[index]?.submodules?.[childIndex] ?? submodel.percentage,
    })),
  }))
}

function getBranchCourseModuleWeightageSummary(models = []) {
  const totalModules = Array.isArray(models) ? models.length : 0

  return {
    totalWeightage: 100,
    moduleCount: totalModules,
    distributionLabel: totalModules
      ? `${totalModules} Module${totalModules === 1 ? '' : 's'} • Equal Distribution`
      : 'No modules added yet',
  }
}

function mergeBranchCourseModelHierarchies(primaryModels = [], fallbackModels = []) {
  const normalizedPrimaryModels = normalizeBranchCourseModels(primaryModels)
  const normalizedFallbackModels = normalizeBranchCourseModels(fallbackModels)

  if (!normalizedPrimaryModels.length) return normalizedFallbackModels
  if (!normalizedFallbackModels.length) return normalizedPrimaryModels

  return normalizedPrimaryModels.map((model, index) => {
    const fallbackModel = normalizedFallbackModels[index] || {}
    const primarySubmodels = Array.isArray(model.submodels) ? model.submodels : []
    const fallbackSubmodels = Array.isArray(fallbackModel.submodels) ? fallbackModel.submodels : []

    return {
      ...fallbackModel,
      ...model,
      submodels: primarySubmodels.length ? primarySubmodels : fallbackSubmodels,
    }
  })
}

function createBranchCourseErrors(form) {
  const basic = {}
  const hierarchy = {
    models: [],
  }

  const normalizedCourseCode = normalizeBranchCourseCode(form.courseCode)
  if (normalizedCourseCode.length <= COURSE_CODE_PREFIX.length) basic.courseCode = 'Course Code is required.'
  if (!String(form.courseType || '').trim()) basic.courseType = 'Course Type is required.'
  if (!String(form.name || '').trim()) basic.name = 'Course Name is required.'
  if (!String(form.mode || '').trim()) basic.mode = 'Mode is required.'
  if (!String(form.duration || '').trim()) basic.duration = 'Duration (Months) is required.'
  if (String(form.duration || '').trim() && Number(form.duration) <= 0) basic.duration = 'Duration must be greater than zero.'
  if (!String(form.hours || '').trim()) basic.hours = 'Hours is required.'
  if (String(form.hours || '').trim() && Number(form.hours) <= 0) basic.hours = 'Hours must be greater than zero.'
  if (!String(form.actualFees || '').trim()) basic.actualFees = 'Standard Course Fee is required.'
  if (!String(form.registrationFees || '').trim()) basic.registrationFees = 'Registration Fee is required.'
  if (!String(form.status || '').trim()) basic.status = 'Status is required.'
  if (String(form.discount || '').trim() && Number(form.discount) < 0) basic.discount = 'Discount must be zero or greater.'
  if (!String(form.academicTestCount || '').trim()) basic.academicTestCount = 'Academic Test Count is required.'
  else if (!Number.isInteger(Number(form.academicTestCount)) || Number(form.academicTestCount) < 1) basic.academicTestCount = 'Academic Test Count must be at least 1.'

  const normalizedModels = normalizeBranchCourseModels(form.models)
  if (!normalizedModels.length) {
    hierarchy.modelsError = 'At least one model is required.'
  }

  hierarchy.models = normalizedModels.map((model) => {
    const modelErrors = {}
    if (!String(model.name || '').trim()) {
      modelErrors.name = 'Module name is required.'
    }

    const submodels = Array.isArray(model.submodels) ? model.submodels : []
    if (!submodels.length) {
      modelErrors.submodelsError = 'At least one submodel is required.'
    }

    const submoduleKeys = new Set()
    modelErrors.submodels = submodels.map((submodel) => {
      const submodelErrors = {}
      if (!String(submodel.name || '').trim()) {
        submodelErrors.name = 'Submodel name is required.'
      }
      const submoduleKey = normalizeBranchSubmoduleKey(submodel.name)
      if (submoduleKey && submoduleKeys.has(submoduleKey)) {
        submodelErrors.name = 'Submodule name already exists in this module.'
      }
      if (submoduleKey) submoduleKeys.add(submoduleKey)
      return submodelErrors
    })

    return modelErrors
  })

  return { basic, hierarchy }
}

function getBranchCourseDuplicateErrors(form, existingCourses = [], editingCourseId = null) {
  const normalizedCourseCode = normalizeBranchCourseCode(form.courseCode).replace(/[^A-Z0-9]/gi, '').trim().toLowerCase()
  const normalizedCourseName = normalizeCourseNameKey(form.name)
  const normalizedEditingCourseId = String(editingCourseId || '').trim().toLowerCase()

  const courses = Array.isArray(existingCourses) ? existingCourses : []
  const duplicateCourseCode = courses.some((course) => {
    const courseId = String(course?.id || '').trim().toLowerCase()
    const courseCode = String(course?.courseCode || '').replace(/[^A-Z0-9]/gi, '').trim().toLowerCase()
    return courseId !== normalizedEditingCourseId && normalizedCourseCode.length > COURSE_CODE_PREFIX.replace(/[^A-Z0-9]/gi, '').length && courseCode === normalizedCourseCode
  })
  const duplicateCourseName = courses.some((course) => {
    const courseId = String(course?.id || '').trim().toLowerCase()
    const courseName = normalizeCourseNameKey(course?.name || course?.courseName)
    return courseId !== normalizedEditingCourseId && normalizedCourseName && courseName === normalizedCourseName
  })

  return {
    ...(duplicateCourseCode ? { courseCode: 'Course code already exists.' } : {}),
    ...(duplicateCourseName ? { name: 'Course name already exists.' } : {}),
  }
}

function normalizeBranchSubmoduleKey(value = '') {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ')
}

function parseBulkBranchSubmoduleNames(value = '') {
  const seen = new Set()
  const names = []
  let duplicateCount = 0

  String(value || '').split(/\r?\n/).forEach((line) => {
    const name = line.trim()
    if (!name) return

    const key = normalizeBranchSubmoduleKey(name)
    if (seen.has(key)) {
      duplicateCount += 1
      return
    }

    seen.add(key)
    names.push(name)
  })

  return { names, duplicateCount }
}

function formatBranchAdminDisplayName(value) {
  const text = String(value || '').trim()
  if (!text) return 'Branch Admin'

  return text.replace(/^KKJ\s*[-–—:]?\s*/i, '').trim() || 'Branch Admin'
}

function formatBranchCourseMoney(value) {
  const text = String(value || '').trim()
  if (!text) return '-'
  return `₹${text}`
}

function formatBranchCourseAmountInWords(value) {
  const normalized = String(value ?? '').replace(/,/g, '').trim()
  if (!normalized) return '-'

  const number = Number(normalized)
  if (!Number.isFinite(number)) return '-'
  if (number === 0) return 'Zero'

  const ones = [
    'Zero',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ]

  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ]

  const convertBelowThousand = (num) => {
    let result = ''

    if (num >= 100) {
      result += `${ones[Math.floor(num / 100)]} Hundred `
      num %= 100
    }

    if (num >= 20) {
      result += `${tens[Math.floor(num / 10)]} `
      num %= 10
    }

    if (num > 0) {
      result += `${ones[num]} `
    }

    return result.trim()
  }

  let result = ''
  let remaining = Math.floor(number)

  const crore = Math.floor(remaining / 10000000)
  remaining %= 10000000

  const lakh = Math.floor(remaining / 100000)
  remaining %= 100000

  const thousand = Math.floor(remaining / 1000)
  remaining %= 1000

  if (crore > 0) {
    result += `${convertBelowThousand(crore)} Crore `
  }

  if (lakh > 0) {
    result += `${convertBelowThousand(lakh)} Lakh `
  }

  if (thousand > 0) {
    result += `${convertBelowThousand(thousand)} Thousand `
  }

  if (remaining > 0) {
    result += convertBelowThousand(remaining)
  }

  return result.trim()
}

function formatBranchCoursePercentage(value) {
  if (value === null || value === undefined || value === '') return '-'
  const number = Number(value)
  return Number.isFinite(number) ? number.toFixed(2) + '%' : '-'
}

function formatBranchCourseDate(value) {
  const date = new Date(String(value || '').trim())
  if (Number.isNaN(date.getTime())) return '-'

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function formatBranchCourseFinalFee(course) {
  const actualFees = Number(course?.actualFees || 0)
  const registrationFees = Number(course?.registrationFees || 0)
  const discount = Number(course?.discount || 0)

  if ([actualFees, registrationFees, discount].some((value) => Number.isNaN(value))) {
    return '-'
  }

  return formatBranchCourseAmount(Math.max(actualFees + registrationFees - discount, 0))
}

function normalizeBranchCourseRecord(course = {}, index = 0) {
  const installmentTemplate = normalizeBranchInstallmentTemplate(course.installmentTemplate, {
    templateName: 'Standard Installment Plan',
    installmentCount: 3,
    installments: createBranchInstallmentAmounts(3, ''),
    dueRule: 'Admission',
    allowCustomization: true,
    status: 'Active',
  })
  const assignedFaculty = Array.isArray(course.assignedFaculty)
    ? course.assignedFaculty
        .map((faculty) => {
          const id = String(
            faculty?.id ||
            faculty?.facultyId ||
            faculty?.facultyUserId ||
            faculty?.userId ||
            '',
          ).trim()
          const name = String(faculty?.name || faculty?.facultyName || faculty?.fullName || '').trim()

          if (!id && !name) return null

          return {
            ...faculty,
            id: id || name,
            facultyId: faculty?.facultyId || id || '',
            facultyUserId: faculty?.facultyUserId || faculty?.userId || id || '',
            name: name || id,
            email: String(faculty?.email || faculty?.facultyEmail || '').trim(),
            phone: String(faculty?.phone || faculty?.facultyPhone || '').trim(),
            status: faculty?.status || faculty?.recordStatus || 'ACTIVE',
          }
        })
        .filter(Boolean)
    : []

  return {
    ...course,
    id: String(
      course.id ||
      course.branchCourseId ||
      course.dbId ||
      course.courseId ||
      course.courseCode ||
      course.name ||
      `branch-course-${index + 1}`,
    ),
    courseCode: String(course.courseCode || '').trim(),
    courseType: String(course.courseType || '').trim(),
    name: String(course.name || '').trim(),
    mode: String(course.mode || '').trim(),
    duration: String(course.duration ?? '').trim(),
    hours: String(course.hours ?? '').trim(),
    actualFees: String(course.actualFees ?? '').trim(),
    registrationFees: String(course.registrationFees ?? '').trim(),
    discount: String(course.discount ?? '').trim(),
    academicTestCount: String(course.academicTestCount ?? 0).trim(),
    status: String(course.status || 'Active').trim(),
    batches: Number(course.batches || 0),
    students: Number(course.students || 0),
    models: normalizeBranchCourseModels(course.models || course.courseModels || course.modules || []),
    assignedFaculty,
    paymentPlans: buildBranchCoursePaymentPlanSelectionsFromRecord(course),
    installmentTemplate,
    createdAt: String(course.createdAt || new Date().toISOString()),
  }
}

function resolveBranchCourseEditableId(course = {}, availableCourses = []) {
  const directId = String(course?.id || course?.branchCourseId || course?.dbId || course?.courseId || '').trim()
  if (directId) return directId

  const courseCode = String(course?.courseCode || '').trim().toLowerCase()
  const courseName = String(course?.name || course?.courseName || '').trim().toLowerCase()

  const matchedCourse = Array.isArray(availableCourses)
    ? availableCourses.find((item) => {
      const itemCode = String(item?.courseCode || '').trim().toLowerCase()
      const itemName = String(item?.name || item?.courseName || '').trim().toLowerCase()
      return (courseCode && itemCode === courseCode) || (courseName && itemName === courseName)
    })
    : null

  return String(matchedCourse?.id || '').trim()
}

function buildBranchCoursePayload(form) {
  const models = buildBranchCourseModelPayload(form.models)
  const finalFee = getBranchCourseFinalFeeValue(form)
  const paymentPlans = buildBranchCoursePaymentPlanPayloadSelections(form.paymentPlans, finalFee)
  const primaryPaymentPlan = paymentPlans[0] || null

  return {
    expectedUpdatedAt: form.expectedUpdatedAt,
    courseCode: normalizeBranchCourseCode(form.courseCode),
    courseType: String(form.courseType || '').trim(),
    name: String(form.name || '').trim(),
    mode: form.mode,
    duration: form.duration,
    hours: form.hours,
    actualFees: form.actualFees,
    registrationFees: form.registrationFees,
    discount: form.discount || '0',
    academicTestCount: form.academicTestCount,
    status: form.status,
    models,
    courseModels: models,
    modules: models,
    paymentPlans,
    paymentPlanSelections: paymentPlans,
    installmentTemplate: primaryPaymentPlan ? buildBranchCourseInstallmentTemplateFromPaymentPlan(primaryPaymentPlan, finalFee) : null,
  }
}
function createInitialBranchCourseForm() {
  return {
    courseCode: COURSE_CODE_PREFIX,
    courseType: '',
    name: '',
    mode: '',
    duration: '',
    hours: '',
    actualFees: '0',
    registrationFees: '',
    discount: '',
    academicTestCount: '',
    status: 'Active',
    models: [],
    paymentPlans: [],
  }
}

function normalizeBranchCourseCode(value = '') {
  const normalized = String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')

  const suffix = normalized.startsWith('CIS') ? normalized.slice(3) : normalized
  return `${COURSE_CODE_PREFIX}${suffix}`
}

function normalizeCourseNameKey(value = '') {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ')
}

function getNextBranchCourseCode(branchCode, courses = []) {
  const prefix = getBranchEntityPrefix(branchCode, 'COU')
  const compactPrefix = prefix.replace(/[^A-Z0-9]/gi, '').toUpperCase()
  const maxSequence = (Array.isArray(courses) ? courses : []).reduce((max, course) => {
    const compactCode = String(course?.courseCode || '').replace(/[^A-Z0-9]/gi, '').toUpperCase()
    const match = compactCode.match(new RegExp(`^${compactPrefix}(\\d+)$`))
    return match ? Math.max(max, Number(match[1]) || 0) : max
  }, 0)
  return `${prefix}${String(maxSequence + 1).padStart(3, '0')}`
}

function buildBranchCourseFormFromRecord(course = {}) {
  const installmentTemplate = normalizeBranchInstallmentTemplate(course.installmentTemplate, {
    templateName: 'Standard Installment Plan',
    installmentCount: 3,
    installments: createBranchInstallmentAmounts(3, ''),
    dueRule: 'Admission',
    allowCustomization: true,
    status: 'Active',
  })

  return {
    expectedUpdatedAt: course.updatedAt,
    courseCode: String(course.courseCode || COURSE_CODE_PREFIX).trim() || COURSE_CODE_PREFIX,
    courseType: String(course.courseType || '').trim(),
    name: String(course.name || '').trim(),
    mode: String(course.mode || '').trim(),
    duration: String(course.duration ?? '').trim(),
    hours: String(course.hours ?? '').trim(),
    actualFees: String(course.actualFees ?? '').trim(),
    registrationFees: String(course.registrationFees ?? '').trim(),
    discount: String(course.discount ?? '').trim(),
    academicTestCount: String(course.academicTestCount ?? 0).trim(),
    status: String(course.status || 'Active').trim() || 'Active',
    installmentTemplate,
    assignedFaculty: Array.isArray(course.assignedFaculty)
      ? course.assignedFaculty.map((faculty) => ({
          ...faculty,
          id: String(faculty?.id || faculty?.facultyId || faculty?.facultyUserId || faculty?.userId || '').trim(),
          name: String(faculty?.name || faculty?.facultyName || faculty?.fullName || '').trim(),
        })).filter((faculty) => faculty.id || faculty.name)
      : [],
    models: normalizeBranchCourseModels(course.models || course.courseModels || course.modules || []),
    paymentPlans: buildBranchCoursePaymentPlanSelectionsFromRecord(course),
  }
}

function apiErrorMessage(error, fallback) {
  return error?.body?.message || error?.body?.error || error?.message || fallback
}

function normalizeStudentIdSuffix(value = '') {
  return String(value || '').replace(/\D/g, '')
}

function buildStudentIdFromSuffix(suffix = '') {
  const normalizedSuffix = normalizeStudentIdSuffix(suffix)
  if (!normalizedSuffix) return ''
  return `${STUDENT_ID_PREFIX}${normalizedSuffix.padStart(Math.max(3, normalizedSuffix.length), '0')}`
}

function getBranchCourseDraftStorageKey(identifier = '') {
  const text = String(identifier || '').trim()
  return `${COURSE_DRAFT_STORAGE_PREFIX}${text || 'new'}`
}

function readBranchCourseDraft(identifier = '') {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.localStorage.getItem(getBranchCourseDraftStorageKey(identifier))
    if (!raw) return null
    return JSON.parse(raw)
  } catch (error) {
    return null
  }
}

function writeBranchCourseDraft(identifier = '', draft = null) {
  if (typeof window === 'undefined') return

  const storageKey = getBranchCourseDraftStorageKey(identifier)
  try {
    if (!draft) {
      window.localStorage.removeItem(storageKey)
      return
    }

    window.localStorage.setItem(storageKey, JSON.stringify(draft))
  } catch (error) {
    // Ignore draft persistence failures and continue with in-memory state.
  }
}

export function BranchDashboardPage({ embeddedMode = false, branchData = null, initialSection = 'dashboard', initialStudentEditId = '', initialStudent360Id = '', onInitialStudentEditSaved, onEmbeddedStudentSaved, onEmbeddedStudent360Back, admissionOnlyMode = false, admissionLead = null, onAdmissionCancel, onAdmissionComplete }) {
  const location = useLocation()
  const navigate = useNavigate()
  const routeParams = useParams()
  const { isAuthenticated, role, signOut, user, session } = useAuth()
  const { subscribeEvent } = useSocket()
  const branchViewParams = new URLSearchParams(location.search)
  const branchViewStudentId = embeddedMode ? String(branchViewParams.get('student') || '') : ''
  const isStudentCalendarRoute = /\/branch-dashboard\/students\/[^/]+\/calendar\/?$/.test(location.pathname)
  const student360Id = !isStudentCalendarRoute
    ? initialStudent360Id || routeParams.studentId || location.pathname.match(/^\/branch-dashboard\/students\/([^/]+)\/?$/)?.[1] || (branchViewParams.get('section') === 'student-360' ? branchViewStudentId : '')
    : ''
  const studentCalendarId = isStudentCalendarRoute
    ? routeParams.studentId || location.pathname.match(/\/branch-dashboard\/students\/([^/]+)\/calendar\/?$/)?.[1] || (branchViewParams.get('section') === 'student-calendar' ? branchViewStudentId : '')
    : ''
  const routeSection = student360Id
    ? 'student-360'
    : studentCalendarId
      ? 'student-calendar'
      : getBranchDashboardSectionFromPath(location.pathname, location.search) || initialSection
  const [requestedSidebarSection, setRequestedSidebarSection] = useState('')
  // Detail routes must always win over the temporary sidebar state. Without
  // this priority, clicking a student row can update the URL while the old
  // `students` list remains rendered until a full refresh.
  const activeSection = student360Id
    ? 'student-360'
    : studentCalendarId
      ? 'student-calendar'
      : requestedSidebarSection || routeSection
  const calendarOrigin = activeSection === 'calendar' ? branchViewParams.get('from') : ''
  const sidebarActiveSection = ['profile', 'institute-leave'].includes(calendarOrigin)
    ? calendarOrigin
    : activeSection
  const [resolvedBranchRoleAccess, setResolvedBranchRoleAccess] = useState('')
  const [isSalesAdminDashboardMode, setIsSalesAdminDashboardMode] = useState(false)
  const isSuperAdminEmbeddedView = embeddedMode && !admissionOnlyMode && String(role || '').toUpperCase().replace(/[^A-Z0-9]/g, '') === 'SUPERADMIN'
  const isBranchAdminWorkLogEnabled = !embeddedMode && String(role || '').toUpperCase().replace(/[^A-Z0-9]/g, '') === 'BRANCHADMIN'
  const isBranchAdminReadOnlyWorkLogView = Boolean(embeddedMode && branchData?.adminUserId)
  const hasLeadManagementAccess = isSuperAdminEmbeddedView || String(user?.role || session?.user?.role || '').toLowerCase() === 'branch-admin'



  useEffect(() => {
    if (activeSection === 'lead-management' && !hasLeadManagementAccess) {
      navigate('/branch-dashboard', { replace: true })
    }
  }, [activeSection, hasLeadManagementAccess, navigate])

  useEffect(() => {
    setRequestedSidebarSection('')
  }, [location.pathname, location.search])
  const [expandedSidebarGroups, setExpandedSidebarGroups] = useState(() => ({
    courses: false,
    academic: ['courses', 'course-import'].includes(sidebarActiveSection),
    faculty: ['faculty', 'sales-admin'].includes(sidebarActiveSection),
    students: ['students', 'student-management', 'completed-students', 'courses', 'batches', 'installments', 'progress-notifications', 'institute-leave', 'faculty-leave', 'sales-admin-leave-requests', 'discontinuations'].includes(sidebarActiveSection),
    management: ['institute-leave', 'faculty-leave', 'sales-admin-leave-requests', 'progress-notifications', 'faculty-edit-requests', 'discontinuations'].includes(sidebarActiveSection),
  }))
  const [expandedSidebarNestedGroups, setExpandedSidebarNestedGroups] = useState({})
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false
    try {
      return window.localStorage.getItem(BRANCH_SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true'
    } catch {
      return false
    }
  })
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isMobileViewport, setIsMobileViewport] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia('(max-width: 991px)').matches
  ))
  const [openSidebarFlyout, setOpenSidebarFlyout] = useState('')
  const sidebarFlyoutCloseTimerRef = useRef(null)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 991px)')
    const handleViewportChange = (event) => setIsMobileViewport(event.matches)
    setIsMobileViewport(mediaQuery.matches)
    mediaQuery.addEventListener?.('change', handleViewportChange)
    return () => mediaQuery.removeEventListener?.('change', handleViewportChange)
  }, [])

  useEffect(() => () => {
    if (sidebarFlyoutCloseTimerRef.current) window.clearTimeout(sidebarFlyoutCloseTimerRef.current)
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(BRANCH_SIDEBAR_COLLAPSED_STORAGE_KEY, String(isSidebarCollapsed))
    } catch {
      // Ignore storage restrictions and keep the in-memory sidebar state.
    }
  }, [isSidebarCollapsed])

  const isSidebarFlyoutMode = isSidebarCollapsed && !isMobileViewport

  const scheduleSidebarFlyoutClose = useCallback(() => {
    if (sidebarFlyoutCloseTimerRef.current) window.clearTimeout(sidebarFlyoutCloseTimerRef.current)
    sidebarFlyoutCloseTimerRef.current = window.setTimeout(() => {
      setOpenSidebarFlyout('')
      sidebarFlyoutCloseTimerRef.current = null
    }, 140)
  }, [])

  const cancelSidebarFlyoutClose = useCallback(() => {
    if (!sidebarFlyoutCloseTimerRef.current) return
    window.clearTimeout(sidebarFlyoutCloseTimerRef.current)
    sidebarFlyoutCloseTimerRef.current = null
  }, [])

  useEffect(() => {
    if (!isSidebarFlyoutMode) setOpenSidebarFlyout('')
  }, [isSidebarFlyoutMode])

  useEffect(() => {
    if (!openSidebarFlyout || !isSidebarFlyoutMode) return undefined
    const closeOnOutsideClick = (event) => {
      const sidebarGroup = event.target.closest?.('.branch-dashboard-sidebar-group')
      if (sidebarGroup?.classList.contains('has-open-flyout')) return
      setOpenSidebarFlyout('')
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [isSidebarFlyoutMode, openSidebarFlyout])

  useEffect(() => {
  const parentByChild = { faculty: 'faculty', 'sales-admin-directory': 'sales-crm', admissions: 'sales-crm', 'sales-crm-admitted-students': 'sales-crm', 'sales-crm-admissions': 'sales-crm', 'sales-crm-reports': 'sales-crm', 'lead-management': 'sales-crm', students: 'student-management', 'student-management': 'student-management', 'completed-students': 'student-management', courses: 'academic', batches: 'academic', installments: 'academic', payments: 'academic', 'exams-results': 'academic', 'academic-tests': 'academic', 'institute-leave': 'leave-management', 'faculty-leave': 'leave-management', 'sales-admin-leave-requests': 'leave-management', 'progress-notifications': 'leave-management', 'faculty-edit-requests': 'leave-management', discontinuations: 'leave-management', 'helpdesk-tickets': 'helpdesk', 'helpdesk-knowledge-base': 'helpdesk', 'helpdesk-contact-support': 'helpdesk' }
    const parent = sidebarActiveSection === 'sales-admin' ? 'faculty' : parentByChild[sidebarActiveSection]
    if (!parent) return
    setExpandedSidebarGroups((current) => current[parent] ? current : { ...current, [parent]: true })
  }, [sidebarActiveSection])

  useEffect(() => {
    if (activeSection === 'sales-crm' || activeSection === 'admissions' || activeSection === 'sales-admin-directory') {
      setExpandedSidebarNestedGroups((current) => ({ ...current, 'sales-crm': true }))
    }
    if (activeSection === 'progress-notifications') {
      setExpandedSidebarNestedGroups((current) => ({ ...current, 'leave-management': true }))
    }
    if (activeSection === 'institute-leave' || activeSection === 'faculty-leave' || activeSection === 'sales-admin-leave-requests' || activeSection === 'discontinuations') {
      setExpandedSidebarNestedGroups((current) => ({ ...current, 'leave-management': true }))
    }
  }, [activeSection])

  useEffect(() => {
    if (activeSection !== 'faculty-leave') return undefined
    const timer = window.setTimeout(() => window.dispatchEvent(new Event('open-faculty-leave-requests')), 0)
    return () => window.clearTimeout(timer)
  }, [activeSection])

  useEffect(() => {
    if (activeSection !== 'institute-leave') return undefined
    const timer = window.setTimeout(() => window.dispatchEvent(new Event('open-institute-leave')), 0)
    return () => window.clearTimeout(timer)
  }, [activeSection])

  const goToBranchSection = useCallback(
    (section = 'dashboard', options = {}) => {
      const nextSection = String(section || '').trim().toLowerCase() || 'dashboard'
      const replace = Boolean(options?.replace)
      const isDashboard = nextSection === 'dashboard'
      const isNotifications = nextSection === 'notifications'
      const isFacultySkills = nextSection === 'faculty-skills'

      setRequestedSidebarSection(nextSection)

      if (embeddedMode) {
        setIsMobileSidebarOpen(false)
        // Embedded branch dashboards live inside the Super Admin route. Do
        // not navigate the parent URL or it will remount back to Dashboard.
        setRequestedSidebarSection(nextSection)
        return
      }

      if (isNotifications) {
        setIsMobileSidebarOpen(false)
        navigate('/branch-dashboard/notifications', { replace })
        return
      }

      if (isFacultySkills && !embeddedMode) {
        setIsMobileSidebarOpen(false)
        navigate('/branch-dashboard/faculty-skills', { replace })
        return
      }

      if (isDashboard) {
        setIsMobileSidebarOpen(false)
        navigate('/branch-dashboard', { replace })
        return
      }

      setIsMobileSidebarOpen(false)
      const params = new URLSearchParams({ section: nextSection })
      const view = String(options?.view || '').trim()
      if (view) params.set('view', view)
      for (const key of ['adminId', 'batchId']) { const value = String(options?.[key] || '').trim(); if (value) params.set(key, value) }
      navigate(`/branch-dashboard?${params.toString()}`, { replace })    },
    [embeddedMode, location.pathname, navigate],
  )
  const [branchProfile, setBranchProfile] = useState(null)
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false)
  const [logoutLoading, setLogoutLoading] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
  const [branchWorkLogStatus, setBranchWorkLogStatus] = useState(null)
  const branchAttendanceRef = useRef(null)
  const [isPaymentPlanRequiredOpen, setIsPaymentPlanRequiredOpen] = useState(false)
  const [isAddCourseOpen, setIsAddCourseOpen] = useState(false)
  const [isCourseEditLoading, setIsCourseEditLoading] = useState(false)
  const [isAddCourseSaving, setIsAddCourseSaving] = useState(false)
  const [isCourseDeleting, setIsCourseDeleting] = useState(false)
  const isAddCourseSubmitLockedRef = useRef(false)
  const courseSaveIntentRef = useRef(false)
  const [addCourseError, setAddCourseError] = useState('')
  const [courseActionError, setCourseActionError] = useState('')
  const [courseSaveSuccess, setCourseSaveSuccess] = useState(null)
  const [addCourseForm, setAddCourseForm] = useState(() => createInitialBranchCourseForm())
  const [addCourseTouched, setAddCourseTouched] = useState({})
  const [isCourseTypeFocused, setIsCourseTypeFocused] = useState(false)
  const [addCourseStep, setAddCourseStep] = useState(1)
  const [selectedSavedModelIndex, setSelectedSavedModelIndex] = useState(0)
  const [selectedSavedSubmodelIndex, setSelectedSavedSubmodelIndex] = useState(0)
  const [savedCourseHierarchy, setSavedCourseHierarchy] = useState([])
  const [branchCourseCards, setBranchCourseCards] = useState([])
  const [isBranchCoursesLoading, setIsBranchCoursesLoading] = useState(true)
  const [branchBatchGroups, setBranchBatchGroups] = useState([])
  const [isBranchBatchesLoading, setIsBranchBatchesLoading] = useState(false)
  const [courseSearchTerm, setCourseSearchTerm] = useState('')
  const [appliedCourseSearchTerm, setAppliedCourseSearchTerm] = useState('')
  const [courseStatusFilter, setCourseStatusFilter] = useState('all')
  const [courseTypeFilter, setCourseTypeFilter] = useState('all')
  const [courseSortBy, setCourseSortBy] = useState('createdAt')
  const [courseSortOrder, setCourseSortOrder] = useState('desc')
  const [branchCoursePage, setBranchCoursePage] = useState(1)
  const [editingCourseId, setEditingCourseId] = useState('')
  const [openCourseActionMenuId, setOpenCourseActionMenuId] = useState('')
  const [courseActionMenuPosition, setCourseActionMenuPosition] = useState({ top: 0, left: 0 })
  const [courseDeleteTarget, setCourseDeleteTarget] = useState(null)
  const [isCourseEditConfirmOpen, setIsCourseEditConfirmOpen] = useState(false)
  const [courseModuleDeleteTarget, setCourseModuleDeleteTarget] = useState(null)
  const [courseSubmoduleDeleteTarget, setCourseSubmoduleDeleteTarget] = useState(null)
  const [isCourseHierarchyNextConfirmOpen, setIsCourseHierarchyNextConfirmOpen] = useState(false)
  const [inlineSubmoduleEdit, setInlineSubmoduleEdit] = useState(null)
  const [viewCourse, setViewCourse] = useState(null)
  const viewCourseRequestRef = useRef(0)
  const [viewCourseTab, setViewCourseTab] = useState('basic')
  const [expandedViewCourseModuleIds, setExpandedViewCourseModuleIds] = useState([])
  const [viewCoursePaymentPlanOpenId, setViewCoursePaymentPlanOpenId] = useState('')
  const [courseDraftKey, setCourseDraftKey] = useState('')
  const [courseEditorStage, setCourseEditorStage] = useState('module')
  const [isSubmoduleDraftOpen, setIsSubmoduleDraftOpen] = useState(false)
  const [isBulkSubmoduleDraftOpen, setIsBulkSubmoduleDraftOpen] = useState(false)
  const [isCourseSubmoduleListExpanded, setIsCourseSubmoduleListExpanded] = useState(false)
  const [bulkSubmoduleInput, setBulkSubmoduleInput] = useState('')
  const [bulkSubmoduleFeedback, setBulkSubmoduleFeedback] = useState(null)
  const [submoduleDraftRestoreIndex, setSubmoduleDraftRestoreIndex] = useState(0)
  const [submoduleDraftRestoreLength, setSubmoduleDraftRestoreLength] = useState(null)
  const activeSubmoduleInputRef = useRef(null)
  const [branchInstallmentTemplates, setBranchInstallmentTemplates] = useState([])
  const [isBranchInstallmentTemplatesLoading, setIsBranchInstallmentTemplatesLoading] = useState(false)
  const [branchInstallmentTemplatesError, setBranchInstallmentTemplatesError] = useState('')
  const [isPaymentPlanDropdownOpen, setIsPaymentPlanDropdownOpen] = useState(false)
  const [addCourseSavedPaymentPlans, setAddCourseSavedPaymentPlans] = useState([])
  const [addCourseSavedPaymentPlanId, setAddCourseSavedPaymentPlanId] = useState('')
  const [addCoursePaymentPlanSaveAttempted, setAddCoursePaymentPlanSaveAttempted] = useState(false)
  const paymentPlanDropdownRef = useRef(null)

  const [isAssignFacultyOpen, setIsAssignFacultyOpen] = useState(false)
  const [assignFacultyCourse, setAssignFacultyCourse] = useState(null)
  const [selectedFacultyIds, setSelectedFacultyIds] = useState([])
  const [facultyList, setFacultyList] = useState([])
  const [branchRealtimeRefreshToken, setBranchRealtimeRefreshToken] = useState(0)
  const [branchFacultyRecords, setBranchFacultyRecords] = useState([])
  const [assignFacultyPage, setAssignFacultyPage] = useState(1)
  const [assignFacultySuccess, setAssignFacultySuccess] = useState(null)
  const [isAssignFacultySaving, setIsAssignFacultySaving] = useState(false)

  // ── Student state ──
  const [branchStudents, setBranchStudents] = useState([])
  const [isBranchStudentsLoading, setIsBranchStudentsLoading] = useState(true)
  const [approvedDiscontinuationRequests, setApprovedDiscontinuationRequests] = useState([])
  const approvedDiscontinuationLastLoadedAtRef = useRef(0)
  const branchStudentReloadRequestRef = useRef(0)
  const [attendanceReportTarget, setAttendanceReportTarget] = useState(null)
  const [dashboardWidgets, setDashboardWidgets] = useState([])
  const [isWidgetCustomizerOpen, setIsWidgetCustomizerOpen] = useState(false)
  const [isWidgetSaving, setIsWidgetSaving] = useState(false)
  const [widgetSearchQuery, setWidgetSearchQuery] = useState('')
  const [draggedDashboardWidget, setDraggedDashboardWidget] = useState(null)
  const [savedDashboardWidgets, setSavedDashboardWidgets] = useState([])

  const embeddedBranchProfileReady = !embeddedMode || Boolean(branchProfile)
  const approvedDiscontinuationScope = String(
    embeddedMode
      ? (branchProfile?.id || branchProfile?.branchId || branchData?.id || branchData?.branchId || "")
      : (user?.id || user?.email || ""),
  ).trim()

  const loadApprovedDiscontinuationRequests = useCallback((options = {}) => {
    if (!['dashboard', 'payments'].includes(activeSection) || admissionOnlyMode) return Promise.resolve([])
    if ((!embeddedMode && role !== "branch-admin") || !embeddedBranchProfileReady) return Promise.resolve([])

    const force = options?.force === true
    const requestKey = "approved-discontinuation:" + approvedDiscontinuationScope
    const now = Date.now()
    if (!force && now - approvedDiscontinuationLastLoadedAtRef.current < BRANCH_LIVE_REFRESH_DEDUPE_MS) {
      return Promise.resolve([])
    }
    approvedDiscontinuationLastLoadedAtRef.current = now

    return shareRecentBranchDashboardRequest(
      requestKey,
      () => shareInFlightRequest(
        requestKey,
        async () => {
          const query = new URLSearchParams({ status: "APPROVED" })
          if (approvedDiscontinuationScope) query.set("branchId", approvedDiscontinuationScope)
          const response = await request(`/student-discontinuation?${query.toString()}`, {
            ...(embeddedMode && approvedDiscontinuationScope ? { impersonateBranchId: approvedDiscontinuationScope } : {}),
          })
          return Array.isArray(response?.data) ? response.data : []
        },
      ),
    ).then((rows) => {
      setApprovedDiscontinuationRequests(rows)
      return rows
    }).catch((error) => {
      approvedDiscontinuationLastLoadedAtRef.current = 0
      console.error("Failed to load approved discontinuation financials:", error)
      setApprovedDiscontinuationRequests([])
      return []
    })
  }, [activeSection, admissionOnlyMode, approvedDiscontinuationScope, embeddedBranchProfileReady, embeddedMode, role])
  useEffect(() => {
    void loadApprovedDiscontinuationRequests()
  }, [loadApprovedDiscontinuationRequests])
  useEffect(() => {
    let refreshTimer = null
    const scheduleRefresh = () => {
      if (document.visibilityState === 'hidden' || refreshTimer !== null) return
      refreshTimer = window.setTimeout(() => {
        refreshTimer = null
        void loadApprovedDiscontinuationRequests()
      }, 250)
    }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') scheduleRefresh()
    }

    window.addEventListener('focus', scheduleRefresh)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      window.removeEventListener('focus', scheduleRefresh)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (refreshTimer !== null) window.clearTimeout(refreshTimer)
    }
  }, [loadApprovedDiscontinuationRequests])

  const discontinuedFinancialSummary = useMemo(() => {
    const latestByStudent = new Map()
    approvedDiscontinuationRequests.forEach((item) => {
      const studentId = String(item?.branchStudentId || item?.student?.id || item?.student?.studentId || '').trim()
      if (!studentId || latestByStudent.has(studentId)) return
      latestByStudent.set(studentId, item)
    })
    const rows = [...latestByStudent.values()]
    const getStudentKeys = (item) => [
      item?.branchStudentId,
      item?.student?.id,
      item?.student?.studentId,
      item?.student?.studentCode,
    ].map((value) => String(value || '').trim()).filter(Boolean)
    return {
      studentIds: new Set(rows.flatMap(getStudentKeys)),
      totalPaid: rows.reduce((sum, item) => sum + Number(item.financialSnapshot?.totalPaid || 0), 0),
      totalNotCollectible: rows.reduce((sum, item) => {
        const student = item.student || {}
        const installments = Array.isArray(student.installments) ? student.installments : []
        const totalFee = installments.length
          ? installments.reduce((value, installment) => value + Number(installment?.amount || 0), 0)
          : Number(student.courseAmount || item.financialSnapshot?.finalCourseFee || 0)
        const paidAmount = installments.length
          ? installments.reduce((value, installment) => value + Number(installment?.amountPaid || 0), 0)
          : Number(item.financialSnapshot?.totalPaid || 0)
        const outstanding = totalFee > 0
          ? Math.max(totalFee - paidAmount, 0)
          : Number(item.financialSnapshot?.finalOutstandingAmount ?? item.financialSnapshot?.outstandingAmount ?? 0)
        return sum + outstanding
      }, 0),
      reductionDetails: rows.map((item) => {
        const studentName = item.student?.studentName || item.student?.name || item.student?.studentId || item.branchStudentId || 'Student'
        const student = item.student || {}
        const installments = Array.isArray(student.installments) ? student.installments : []
        const totalFee = installments.length
          ? installments.reduce((value, installment) => value + Number(installment?.amount || 0), 0)
          : Number(student.courseAmount || item.financialSnapshot?.finalCourseFee || 0)
        const paidAmount = installments.length
          ? installments.reduce((value, installment) => value + Number(installment?.amountPaid || 0), 0)
          : Number(item.financialSnapshot?.totalPaid || 0)
        const outstanding = totalFee > 0
          ? Math.max(totalFee - paidAmount, 0)
          : Number(item.financialSnapshot?.finalOutstandingAmount ?? item.financialSnapshot?.outstandingAmount ?? 0)
        return `Student name: ${studentName}\nAmount: ${formatBranchRupees(outstanding)} not included in Outstanding`
      }).join('\n'),
    }
  }, [approvedDiscontinuationRequests])

  const dashboardWidgetScope = embeddedMode
    ? String(branchData?.id || branchData?.branchId || branchProfile?.id || branchProfile?.branchId || "")
    : "self"
  const canLoadDashboardWidgets = !embeddedMode || Boolean(dashboardWidgetScope)

  useEffect(() => {
    if (admissionOnlyMode) return undefined
    if ((!embeddedMode && role !== 'branch-admin') || !canLoadDashboardWidgets) return undefined
    let active = true
    getBranchDashboardWidgets()
      .then((widgets) => {
        if (!active) return
        const normalizedWidgets = normalizeDashboardWidgets(Array.isArray(widgets) && widgets.length ? widgets : defaultDashboardWidgets)
        setDashboardWidgets(normalizedWidgets)
        setSavedDashboardWidgets(normalizedWidgets)
      })
      .catch((error) => {
        console.error("Failed to load dashboard widget configuration:", error)
        if (active) { setDashboardWidgets(defaultDashboardWidgets); setSavedDashboardWidgets(defaultDashboardWidgets) }
      })
    return () => { active = false }
  }, [admissionOnlyMode, canLoadDashboardWidgets, dashboardWidgetScope, embeddedMode, role])
  const dashboardWidgetKeyByLabel = {
    'This Month Admissions': 'this_month_admissions', 'Batch Availability': 'batch_availability',
    'Total Revenue': 'total_revenue', 'Total Collected': 'total_collected',
    Outstanding: 'outstanding', 'Due Today': 'due_today',
    'Due This Week': 'due_this_week', 'Overdue Amount': 'overdue_amount', 'Collection %': 'collection_percentage',
  }
  const defaultDashboardWidgets = [
    ['this_month_admissions', 'This Month Admissions', 'Student Management'],
    ['total_revenue', 'Total Revenue', 'Fees'],
    ['total_collected', 'Total Collected', 'Fees'],
    ['outstanding', 'Outstanding', 'Fees'],
    ['due_today', 'Due Today', 'Fees'],
    ['due_this_week', 'Due This Week', 'Fees'],
    ['overdue_amount', 'Overdue Amount', 'Fees'],
    ['batch_availability', 'Batch Availability', 'Batch Management'],
    ['collection_percentage', 'Collection %', 'Fees'],
  ].map(([widgetKey, widgetName, category], index) => ({
    widgetKey,
    widgetName,
    category,
    description: `${widgetName} on the branch dashboard`,
    isVisible: true,
    displayOrder: index + 1,
  }))
  const isDashboardWidgetVisible = (label) => {
    if (!dashboardWidgets.length) return true
    const widget = dashboardWidgets.find((item) => item.widgetKey === dashboardWidgetKeyByLabel[label])
    return widget ? widget.isVisible !== false : true
  }
  const normalizeDashboardWidgets = (widgets) => {
    if (!Array.isArray(widgets)) return []
    const orderedWidgets = [...widgets].sort((left, right) => Number(left.displayOrder || 0) - Number(right.displayOrder || 0))
    const pinnedWidgets = orderedWidgets.filter((widget) => widget.isPinned === true)
    const unpinnedWidgets = orderedWidgets.filter((widget) => widget.isPinned !== true)
    return [...pinnedWidgets, ...unpinnedWidgets].map((widget, index) => ({
      ...widget,
      displayOrder: index + 1,
      isPinned: widget.isPinned === true,
    }))
  }
  const withDashboardWidgetOrder = (widgets) => widgets.map((widget, index) => ({ ...widget, displayOrder: index + 1 }))
  const toggleDashboardWidget = (widgetKey) => setDashboardWidgets((current) => current.map((widget) => widget.widgetKey === widgetKey ? { ...widget, isVisible: !widget.isVisible } : widget))
  const visibleDashboardWidgetCount = dashboardWidgets.filter((widget) => widget.isVisible !== false).length
  const areAllDashboardWidgetsVisible = dashboardWidgets.length > 0 && visibleDashboardWidgetCount === dashboardWidgets.length
  const setAllDashboardWidgetsVisible = (isVisible) => setDashboardWidgets((current) => current.map((widget) => ({ ...widget, isVisible })))
  const moveDashboardWidget = (targetKey) => {
    if (!draggedDashboardWidget || draggedDashboardWidget === targetKey) return
    setDashboardWidgets((current) => {
      const order = [...current]
      const fromIndex = order.findIndex((widget) => widget.widgetKey === draggedDashboardWidget)
      const toIndex = order.findIndex((widget) => widget.widgetKey === targetKey)
      if (fromIndex < 0 || toIndex < 0 || order[fromIndex].isPinned !== order[toIndex].isPinned) return current
      const [moved] = order.splice(fromIndex, 1)
      order.splice(toIndex, 0, moved)
      return withDashboardWidgetOrder(order)
    })
    setDraggedDashboardWidget(null)
  }
  const toggleDashboardWidgetPin = (widgetKey) => {
    setDashboardWidgets((current) => {
      const target = current.find((widget) => widget.widgetKey === widgetKey)
      if (!target) return current
      const shouldPin = target.isPinned !== true
      const remainingPinned = current.filter((widget) => widget.widgetKey !== widgetKey && widget.isPinned === true)
      const remainingUnpinned = current.filter((widget) => widget.widgetKey !== widgetKey && widget.isPinned !== true)

      if (shouldPin) {
        return withDashboardWidgetOrder([
          ...remainingPinned,
          { ...target, isPinned: true },
          ...remainingUnpinned,
        ])
      }

      return withDashboardWidgetOrder([
        ...remainingPinned,
        ...remainingUnpinned,
        { ...target, isPinned: false },
      ])
    })
  }
  const dashboardWidgetIconByKey = {
    this_month_admissions: Users,
    batch_availability: Layers3,
    total_revenue: IndianRupee,
    total_collected: Wallet,
    outstanding: FileText,
    due_today: CalendarClock,
    due_this_week: CalendarDays,
    overdue_amount: Clock3,
    collection_percentage: PieChart,
  }
  const saveDashboardWidgetChanges = async () => {
    setIsWidgetSaving(true)
    const saveStartedAt = Date.now()
    try {
      const savedWidgets = normalizeDashboardWidgets(await saveBranchDashboardWidgets(dashboardWidgets))
      setDashboardWidgets(savedWidgets)
      setSavedDashboardWidgets(savedWidgets)
      const remainingIndicatorTime = Math.max(0, 450 - (Date.now() - saveStartedAt))
      if (remainingIndicatorTime) await new Promise((resolve) => window.setTimeout(resolve, remainingIndicatorTime))
      setIsWidgetCustomizerOpen(false)
    }
    catch (error) { console.error('Failed to save dashboard widget configuration:', error) }
    finally { setIsWidgetSaving(false) }
  }
  const [dashboardCourseFilter, setDashboardCourseFilter] = useState('all')
  const [dashboardBatchFilter, setDashboardBatchFilter] = useState('all')
  const [dashboardDatePreset, setDashboardDatePreset] = useState('THIS_MONTH')
  const [dashboardDatePresetDraft, setDashboardDatePresetDraft] = useState('THIS_MONTH')
  const [dashboardDateFrom, setDashboardDateFrom] = useState(() => getBranchDashboardDateRange('THIS_MONTH').from)
  const [dashboardDateTo, setDashboardDateTo] = useState(() => getBranchDashboardDateRange('THIS_MONTH').to)
  const [dashboardCourseDraft, setDashboardCourseDraft] = useState('all')
  const [dashboardBatchDraft, setDashboardBatchDraft] = useState('all')
  const [dashboardDateFromDraft, setDashboardDateFromDraft] = useState(() => getBranchDashboardDateRange('THIS_MONTH').from)
  const [dashboardDateToDraft, setDashboardDateToDraft] = useState(() => getBranchDashboardDateRange('THIS_MONTH').to)
  const [dashboardTrendMode, setDashboardTrendMode] = useState('daily')
  const [isDashboardRefreshing, setIsDashboardRefreshing] = useState(false)
  const [studentSearchTerm, setStudentSearchTerm] = useState('')
  const [appliedStudentSearchTerm, setAppliedStudentSearchTerm] = useState('')
  const [studentCourseFilter, setStudentCourseFilter] = useState('all')
  const [studentStatusFilter, setStudentStatusFilter] = useState('all')
  const [isStudentMonthlyReportOpen, setIsStudentMonthlyReportOpen] = useState(false)
  const [studentSortBy, setStudentSortBy] = useState('createdAt')
  const [studentSortOrder, setStudentSortOrder] = useState('desc')
  const [studentPage, setStudentPage] = useState(1)
  const [isStudentFormOpen, setIsStudentFormOpen] = useState(() => Boolean(admissionOnlyMode && admissionLead))
  const [studentFormMode, setStudentFormMode] = useState('add') // 'add' | 'view' | 'edit'
  const admissionFormOpenedRef = useRef('')
  const studentFormModalRef = useRef(null)
  const initialStudentEditOpenedRef = useRef('')
  const [studentFormStep, setStudentFormStep] = useState(1)
  const [studentForm, setStudentForm] = useState(() => {
    const initialForm = createInitialStudentForm(admissionLead?.branchId || admissionLead?.branch?.id || '')
    return admissionOnlyMode ? applyAdmissionLeadToStudentForm(initialForm, admissionLead) : initialForm
  })
  // Step 3 edits one course at a time. Keep the other course drafts here so a
  // student can be enrolled into multiple courses without losing per-course
  // batch, schedule, mode, date and fee values.
  const [studentSelectedCourseIds, setStudentSelectedCourseIds] = useState(() => (
    admissionOnlyMode && admissionLead?.courseId ? [String(admissionLead.courseId)] : []
  ))
  const [studentCourseDrafts, setStudentCourseDrafts] = useState({})
  const [studentArrangementType, setStudentArrangementType] = useState('SINGLE')
  const [studentCommonDiscount, setStudentCommonDiscount] = useState({ type: 'FIXED', value: '' })
  const [studentFirstCourseId, setStudentFirstCourseId] = useState('')
  const [studentCombinedPaymentPlanId, setStudentCombinedPaymentPlanId] = useState('')
  const [studentCombinedPaymentPlan, setStudentCombinedPaymentPlan] = useState('')
  const [studentCourseSearch, setStudentCourseSearch] = useState(() => (
    admissionOnlyMode ? String(admissionLead?.course?.name || admissionLead?.courseName || '').trim() : ''
  ))
  const [studentCourseSearchFocused, setStudentCourseSearchFocused] = useState(false)
  const [isStudentBatchDropdownOpen, setIsStudentBatchDropdownOpen] = useState(false)
  const studentBatchDropdownRef = useRef(null)
  const [studentInstallmentDueDates, setStudentInstallmentDueDates] = useState([])
  const [studentInstallmentDatesCustomized, setStudentInstallmentDatesCustomized] = useState(false)
  const studentFeePreviewKeyRef = useRef('')
  const studentEditDueDatesRef = useRef(null)
  const [studentFormTouched, setStudentFormTouched] = useState({})
  const [studentPhoneRemoteDuplicates, setStudentPhoneRemoteDuplicates] = useState({ mobile: false, parent: false })
  const mobileDuplicateCheckRequestRef = useRef(0)
  const [isStudentSetupRequiredOpen, setIsStudentSetupRequiredOpen] = useState(false)
  const [studentDeleteTarget, setStudentDeleteTarget] = useState(null)
  const [recordPaymentStudent, setRecordPaymentStudent] = useState(null)
  const [pendingRecordPaymentStudent, setPendingRecordPaymentStudent] = useState(null)
  const [showPaymentHistory, setShowPaymentHistory] = useState(false)
  const [paymentHistoryFilter, setPaymentHistoryFilter] = useState('all');
  const [paymentHistoryDate, setPaymentHistoryDate] = useState("");
  const [paymentModeFilter, setPaymentModeFilter] = useState('all');
  const [paymentHistoryActionMenuId, setPaymentHistoryActionMenuId] = useState('');
  const [paymentHistoryActionMenuPosition, setPaymentHistoryActionMenuPosition] = useState({ top: 0, left: 0 });
  const [selectedPaymentHistory, setSelectedPaymentHistory] = useState(null);
  const [paymentHistorySearch, setPaymentHistorySearch] = useState('');
  const [appliedPaymentHistorySearch, setAppliedPaymentHistorySearch] = useState('');
  const [ledgerStudent, setLedgerStudent] = useState(null)
  const [ledgerView, setLedgerView] = useState({ entries: [], summary: null, source: 'local' })
  const [ledgerLoading, setLedgerLoading] = useState(false)
  const [ledgerError, setLedgerError] = useState('')
  const [studentActionMenuId, setStudentActionMenuId] = useState('')
  const [studentActionMenuPosition, setStudentActionMenuPosition] = useState({ top: 0, left: 0 })
  const studentActionMenuRef = useRef(null)
  const studentActionMenuCloseTimerRef = useRef(null)
  const studentActionMenuHoverCountRef = useRef(0)
  const paymentHistoryActionMenuRef = useRef(null)
  const paymentHistoryActionCloseTimerRef = useRef(null)
const [paymentSearchTerm, setPaymentSearchTerm] = useState('')
const [paymentStatusFilter, setPaymentStatusFilter] = useState('all')
const [paymentPage, setPaymentPage] = useState(1)
const BRANCH_PAYMENTS_PER_PAGE = 5
const [paymentHistoryPage, setPaymentHistoryPage] = useState(1)
const BRANCH_PAYMENT_HISTORY_PER_PAGE = 5
  const [viewStudentDrawer, setViewStudentDrawer] = useState(null)
  const [studentDetailsTab, setStudentDetailsTab] = useState('basic')
  const [studentSuccessPopup, setStudentSuccessPopup] = useState(null)
  const [inactiveBranchActionPopup, setInactiveBranchActionPopup] = useState(false)
  const [studentFormError, setStudentFormError] = useState('')
  const [instituteLeaves, setInstituteLeaves] = useState([])
  const [isStudentSaving, setIsStudentSaving] = useState(false)
  const [isStudentDeleting, setIsStudentDeleting] = useState(false)
  const [stuCountryOptions, setStuCountryOptions] = useState([])
  const [stuStateOptions, setStuStateOptions] = useState([])
  const [stuCityOptions, setStuCityOptions] = useState([])
  const [isNotificationMenuOpen, setIsNotificationMenuOpen] = useState(false)
  const [selectedBranchNotification, setSelectedBranchNotification] = useState(null)
  const [processingBranchNotification, setProcessingBranchNotification] = useState({ id: '', action: '' })
  const [isMarkingBranchNotifications, setIsMarkingBranchNotifications] = useState(false)
  const [discontinuationReview, setDiscontinuationReview] = useState(null)
  const [discontinuationOutcome, setDiscontinuationOutcome] = useState('DISCONTINUE')
  const [discontinuationNote, setDiscontinuationNote] = useState('')
  const [discontinuationFollowUpDate, setDiscontinuationFollowUpDate] = useState('')
  const [isDiscontinuationReviewSaving, setIsDiscontinuationReviewSaving] = useState(false)
  const [branchNotificationRecords, setBranchNotificationRecords] = useState([])
  const [branchNotificationMeta, setBranchNotificationMeta] = useState({ unreadCount: 0, total: 0 })
  const [isBranchNotificationsLoading, setIsBranchNotificationsLoading] = useState(true)
  const [branchNotificationSearch, setBranchNotificationSearch] = useState('')
  const [branchNotificationDatePreset, setBranchNotificationDatePreset] = useState('all')
  const [branchNotificationFromDate, setBranchNotificationFromDate] = useState('')
  const [branchNotificationToDate, setBranchNotificationToDate] = useState('')
  const [branchNotificationSort, setBranchNotificationSort] = useState('newest')
  const [branchNotificationStatusFilter, setBranchNotificationStatusFilter] = useState('all')
  const [branchNotificationPage, setBranchNotificationPage] = useState(1)
  const [facultyTodayWorkEntries, setFacultyTodayWorkEntries] = useState([])
  const [branchAcademicProgressByStudent, setBranchAcademicProgressByStudent] = useState(() => new Map())
  const [isBranchAcademicProgressLoaded, setIsBranchAcademicProgressLoaded] = useState(false)
  const branchCourseProgressBackfillSignatureRef = useRef('')

  useEffect(() => {
    const handleOutsideClick = (e) => {
      const clickedInsideActions = e.target.closest('.branch-student-actions-cell')
      const clickedInsideMenu = studentActionMenuRef.current?.contains(e.target)

      if (!clickedInsideActions && !clickedInsideMenu) {
        if (studentActionMenuCloseTimerRef.current) {
          clearTimeout(studentActionMenuCloseTimerRef.current)
        }
        setStudentActionMenuId('')
        setStudentActionMenuPosition({ top: 0, left: 0 })
      }
    }

    const closeOnScrollOrResize = () => {
      if (studentActionMenuCloseTimerRef.current) {
        clearTimeout(studentActionMenuCloseTimerRef.current)
      }
      setStudentActionMenuId('')
      setStudentActionMenuPosition({ top: 0, left: 0 })
    }

    document.addEventListener('mousedown', handleOutsideClick)
    window.addEventListener('scroll', closeOnScrollOrResize, true)
    window.addEventListener('resize', closeOnScrollOrResize)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      window.removeEventListener('scroll', closeOnScrollOrResize, true)
      window.removeEventListener('resize', closeOnScrollOrResize)
    }
  }, [])

  useEffect(() => {
    const handleOutsideClick = (e) => {
      const clickedInsideActions = e.target.closest('.payment-history-actions-cell')
      const clickedInsideMenu = paymentHistoryActionMenuRef.current?.contains(e.target)

      if (!clickedInsideActions && !clickedInsideMenu) {
        if (paymentHistoryActionCloseTimerRef.current) {
          clearTimeout(paymentHistoryActionCloseTimerRef.current)
        }
        setPaymentHistoryActionMenuId('')
        setPaymentHistoryActionMenuPosition({ top: 0, left: 0 })
      }
    }

    const closeOnScrollOrResize = () => {
      if (paymentHistoryActionCloseTimerRef.current) {
        clearTimeout(paymentHistoryActionCloseTimerRef.current)
      }
      setPaymentHistoryActionMenuId('')
      setPaymentHistoryActionMenuPosition({ top: 0, left: 0 })
    }

    document.addEventListener('mousedown', handleOutsideClick)
    window.addEventListener('scroll', closeOnScrollOrResize, true)
    window.addEventListener('resize', closeOnScrollOrResize)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      window.removeEventListener('scroll', closeOnScrollOrResize, true)
      window.removeEventListener('resize', closeOnScrollOrResize)
    }
  }, [])

  const openPaymentHistoryActionMenu = useCallback((record = {}, target = null) => {
    const rect = target?.getBoundingClientRect?.()
    const menuWidth = 150
    const menuHeight = 92
    const gap = 6
    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 0
    const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 0

    let left = rect ? rect.left : 0
    let top = rect ? rect.bottom + gap : 0

    if (viewportWidth && left + menuWidth > viewportWidth - 12) {
      left = Math.max(12, viewportWidth - menuWidth - 12)
    }

    if (viewportHeight && top + menuHeight > viewportHeight - 12 && rect) {
      top = Math.max(12, rect.top - menuHeight - gap)
    }

    setPaymentHistoryActionMenuId(record.id || '')
    setPaymentHistoryActionMenuPosition({
      top: Math.max(12, top),
      left: Math.max(12, left),
    })
  }, [])
  const profileMenuRef = useRef(null)
  const notificationMenuRef = useRef(null)
  const notificationDropdownRef = useRef(null)
  const courseActionCloseTimer = useRef(null)
  const branchNotificationsRequestRef = useRef(null)
  const branchNotificationsMutationVersionRef = useRef(0)
  const branchNotificationsRefreshTimerRef = useRef(null)
  const branchNotificationsLastLoadedAtRef = useRef(0)
  const branchNotificationsInitialScopeRef = useRef('')

  const loadBranchCourses = useCallback(async (fallbackCourses = null, branchScopeId = '') => {
    setIsBranchCoursesLoading(true)
    try {
    const activeBranchId = String(
      branchScopeId || branchData?.id || branchData?.branchId || branchProfile?.id || branchProfile?.branchId || '',
    ).trim()

    // Do not render a previously cached branch snapshot while the current
    // branch identity is still being resolved. The snapshot is branch-scoped,
    // so using it without a scope can briefly leak another branch's courses.
    if (!activeBranchId) {
      setBranchCourseCards([])
      return { data: [], meta: null }
    }

      const result = await listAllBranchCourses({
      branchId: activeBranchId,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      })

    const explicitBranchScopeIds = [branchScopeId, branchData?.id, branchData?.branchId].filter(Boolean)
    const resolvedBranchScopeIds = explicitBranchScopeIds.length
      ? explicitBranchScopeIds
      : [branchProfile?.id, branchProfile?.branchId].filter(Boolean)
    const branchScopeIds = new Set([
      ...resolvedBranchScopeIds,
    ].map((value) => String(value).trim().toLowerCase()))
    const branchScopedCourses = (Array.isArray(result?.data) ? result.data : []).filter((course) => {
      if (!branchScopeIds.size) return true
      const courseBranchId = String(course?.branchId || course?.branch?.id || '').trim().toLowerCase()
      const courseBranchCode = String(course?.branchCode || course?.branch?.branchId || '').trim().toLowerCase()
      return branchScopeIds.has(courseBranchId) || branchScopeIds.has(courseBranchCode)
    })
    const nextCourses = mergeBranchCoursesWithSnapshot(branchScopedCourses, activeBranchId)
    saveBranchCourseSnapshot(nextCourses)
    const sourceCourses = Array.isArray(fallbackCourses) ? fallbackCourses : null
    setBranchCourseCards((currentCourses) => {
      const currentCoursesById = new Map(
        (sourceCourses || currentCourses).map((course) => [String(course.id || '').trim(), course]),
      )

      return nextCourses.map((course, index) => {
        const courseId = String(course.id || '').trim()
        const currentCourse = currentCoursesById.get(courseId)
        const mergedCourse = {
          ...currentCourse,
          ...course,
        }

        const incomingModels = normalizeBranchCourseModels(course.models || course.courseModels || course.modules || [])
        const currentModels = normalizeBranchCourseModels(currentCourse?.models || currentCourse?.courseModels || currentCourse?.modules || [])
        const mergedModels = mergeBranchCourseModelHierarchies(
          incomingModels.length ? incomingModels : currentModels,
          currentModels,
        )

        return normalizeBranchCourseRecord(
          {
            ...mergedCourse,
            models: mergedModels,
            courseModels: mergedModels,
            modules: mergedModels,
          },
          index,
        )
      })
    })
      return result
    } finally {
      setIsBranchCoursesLoading(false)
    }
  }, [branchData?.branchId, branchData?.id, branchProfile?.branchId, branchProfile?.id])

  const previousCourseSectionRef = useRef(activeSection)
  useEffect(() => {
    const wasOnCourses = previousCourseSectionRef.current === 'courses'
    previousCourseSectionRef.current = activeSection
    if (activeSection !== 'courses' || wasOnCourses) return
    clearBranchCourseListCache()
    setBranchCoursePage(1)
    void loadBranchCourses()
  }, [activeSection, loadBranchCourses])

  useEffect(() => {
    const handleCourseImportCompleted = () => {
      clearBranchCourseListCache()
      setBranchCoursePage(1)
      // Refresh even if import finishes on the upload page or another section.
      void loadBranchCourses()
    }
    window.addEventListener('cispro:course-import-completed', handleCourseImportCompleted)
    return () => window.removeEventListener('cispro:course-import-completed', handleCourseImportCompleted)
  }, [loadBranchCourses])
  const loadBranchBatches = useCallback(async (branchScopeId = '') => {
    const scopeId = String(branchScopeId || branchProfile?.id || branchProfile?.branchId || branchData?.id || branchData?.branchId || '').trim()
    setIsBranchBatchesLoading(true)
    try {
      if (scopeId) {
        setImpersonateBranchId(scopeId)
      }
      const result = await listBranchBatches({
        page: 1,
        limit: 100,
        sortBy: 'createdAt',
        sortOrder: 'desc',
        ...(scopeId ? { branchId: scopeId } : {}),
      })

      setBranchBatchGroups(Array.isArray(result?.data) ? result.data : [])
      return result
    } finally {
      setIsBranchBatchesLoading(false)
    }
  }, [branchData?.branchId, branchData?.id, branchProfile?.branchId, branchProfile?.id])

  const loadFacultyList = useCallback(async () => {
    try {
      const res = await listBranchFaculty()
      if (res?.data) {
        setBranchFacultyRecords(Array.isArray(res.data) ? res.data : [])
        const mapped = res.data.map((f) => ({
          id: f.facultyId || f.id,
          name: f.name,
          email: f.email,
          phone: f.phone,
          status: f.status,
        }))
        setFacultyList(mapped)
      }
    } catch (error) {
      console.error('Failed to fetch faculty list:', error)
    }
  }, [])

const branchInstallmentTemplatesRequestRef = useRef(null)
 const loadBranchInstallmentPlanOptions = useCallback(async () => {
  // Prevent duplicate requests
  if (branchInstallmentTemplatesRequestRef.current) {
    return branchInstallmentTemplatesRequestRef.current
  }

  const requestPromise = (async () => {
    setIsBranchInstallmentTemplatesLoading(true)
    setBranchInstallmentTemplatesError('')

    try {
      const collectedTemplates = []
      let page = 1
      let totalPages = 1

      do {
        const result = await listBranchInstallmentTemplates({
          page,
          limit: 100,
          sortBy: 'createdAt',
          sortOrder: 'desc',
        })

        collectedTemplates.push(
          ...(Array.isArray(result?.data) ? result.data : [])
        )

        totalPages = Math.max(
          1,
          Number(result?.meta?.totalPages || 1)
        )

        page += 1
      } while (page <= totalPages)

      const uniqueTemplates = []
      const seenTemplateCounts = new Set()
      collectedTemplates.filter((template) => !template.branchCourseId && String(template.status).toUpperCase() === "ACTIVE").forEach((template) => {
        const countKey = String(template.id)
        if (seenTemplateCounts.has(countKey)) return
        seenTemplateCounts.add(countKey)
        uniqueTemplates.push(template)
      })

      setBranchInstallmentTemplates(uniqueTemplates)

      return uniqueTemplates
    } catch (error) {
      console.error('Failed to fetch installment templates:', error)

      setBranchInstallmentTemplates([])
      setBranchInstallmentTemplatesError(
        apiErrorMessage(
          error,
          'Unable to load payment plans right now.'
        )
      )

      return []
    } finally {
      setIsBranchInstallmentTemplatesLoading(false)
      branchInstallmentTemplatesRequestRef.current = null
    }
  })()

  branchInstallmentTemplatesRequestRef.current = requestPromise

  return requestPromise
}, [])

  const loadBranchNotifications = useCallback((options = {}) => {
    if (admissionOnlyMode) return Promise.resolve([])

    const force = options?.force === true
    // Keep one request per authenticated/embedded branch scope while the
    // dashboard mounts, replays effects, or regains focus.
    const authenticatedScope = String(user?.id || user?.email || '').trim().toLowerCase()
    const branchScopeKey = [
      embeddedMode
        ? (branchData?.id || branchData?.branchId || branchProfile?.id || branchProfile?.branchId || '')
        : authenticatedScope,
      embeddedMode
        ? (branchProfile?.branchEmail || branchData?.branchEmail || user?.email || '')
        : authenticatedScope,
    ].join(':')
    const requestKey = "branch-notifications:" + branchScopeKey
    const now = Date.now()
    if (!force && now - branchNotificationsLastLoadedAtRef.current < BRANCH_LIVE_REFRESH_DEDUPE_MS) {
      return branchNotificationsRequestRef.current || Promise.resolve([])
    }
    // A forced refresh must also bypass the shared recent-result cache. The
    // notifications page uses force on entry so a stale dashboard response
    // cannot keep hiding a notification that was just created on the server.
    if (force) recentBranchDashboardRequests.delete(requestKey)
    branchNotificationsLastLoadedAtRef.current = now

    return shareRecentBranchDashboardRequest(requestKey, () => {
      if (branchNotificationsRequestRef.current) {
        return branchNotificationsRequestRef.current
      }

      const requestPromise = (async () => {
        const requestVersion = branchNotificationsMutationVersionRef.current
        // Keep already loaded notifications visible during a background refresh.
        // Showing the full-page skeleton on every refresh makes the page look
        // like it is loading from scratch even when we already have data.
        if (branchNotificationRecords.length === 0) {
          setIsBranchNotificationsLoading(true)
        }
        try {
          // The dashboard only needs the latest notifications for its bell
          // and summary. Load the full page only when the user opens the
          // notifications section, so login is not blocked by a large
          // historical response.
          const notificationLimit = activeSection === 'notifications' ? 100 : 20
          const response = await getNotifications({ limit: notificationLimit, page: 1, timeoutMs: BRANCH_NOTIFICATIONS_TIMEOUT_MS })

          const { data: responseData, meta: responseMeta } = unwrapNotifications(response)
          if (responseMeta?.roleAccess) setResolvedBranchRoleAccess(responseMeta.roleAccess)
          if (requestVersion === branchNotificationsMutationVersionRef.current) {
            setBranchNotificationRecords(responseData)
            setBranchNotificationMeta({
              unreadCount: Number(responseMeta?.unreadCount ?? 0),
              total: Number(responseMeta?.total ?? responseData.length ?? 0),
            })
          }
          void loadApprovedDiscontinuationRequests()
        } catch (error) {
          branchNotificationsLastLoadedAtRef.current = 0
          if (error?.name !== 'AbortError' && error?.status !== 408) {
            console.error('Failed to load branch notifications:', error)
          }
          // A transient refresh failure should not blank the last successful
          // notification list. The next focus/entry refresh can retry it.
        } finally {
          branchNotificationsRequestRef.current = null
          setIsBranchNotificationsLoading(false)
        }
      })()

      branchNotificationsRequestRef.current = requestPromise
      return requestPromise
    })
  }, [
    admissionOnlyMode,
    activeSection,
    branchNotificationRecords.length,
    branchData?.branchEmail,
    branchData?.branchId,
    branchData?.id,
    branchProfile?.branchEmail,
    branchProfile?.branchId,
    branchProfile?.id,
    branchStudents,
    isBranchStudentsLoading,
    embeddedMode,
    loadApprovedDiscontinuationRequests,
    user?.email,
    user?.id,
  ])

  const loadFacultyTodayWorkEntries = useCallback(async () => {
    if (admissionOnlyMode) return []
    try {
      const entries = await listFacultyTodayWorkEntries()
      setFacultyTodayWorkEntries(Array.isArray(entries) ? entries : [])
      return Array.isArray(entries) ? entries : []
    } catch (error) {
      console.error('Failed to load faculty today work entries:', error)
      setFacultyTodayWorkEntries([])
      return []
    }
  }, [admissionOnlyMode])

  useEffect(() => {
    if (!embeddedMode && (!isAuthenticated || role !== 'branch-admin')) {
      navigate('/login', { replace: true })
      return
    }

    let isMounted = true

    if (embeddedMode && branchData) {
      // Set the impersonation context before any embedded branch request starts.
      const embeddedBranchId = branchData.id || branchData.branchId || null
      setImpersonateBranchId(embeddedBranchId)
      setBranchProfile(branchData)
      setResolvedBranchRoleAccess(branchData?.roleAccess || '')
      if (admissionOnlyMode) {
        const context = admissionLead?.admissionContext
        setBranchCourseCards(mergeBranchCoursesWithSnapshot(Array.isArray(context?.courses) ? context.courses : [], embeddedBranchId || ''))
        setBranchBatchGroups((Array.isArray(context?.batches) ? context.batches : []).map((batch) => ({ ...batch, batches: Array.isArray(batch.batches) ? batch.batches : [batch] })))
        setBranchFacultyRecords(Array.isArray(context?.faculty) ? context.faculty : [])
        setFacultyList((Array.isArray(context?.faculty) ? context.faculty : []).map((faculty) => ({ id: faculty.facultyId || faculty.id, name: faculty.name, email: faculty.email, phone: faculty.phone, status: faculty.status })))
        setBranchInstallmentTemplates(Array.isArray(context?.installmentTemplates) ? context.installmentTemplates : [])
        setIsBranchCoursesLoading(false)
        return () => { isMounted = false }
      }
      Promise.allSettled([loadBranchCourses(), loadFacultyList()]).then(([coursesResult]) => {
        if (!isMounted) return
        if (coursesResult.status === 'fulfilled' || coursesResult.value?.data) {
          setBranchCourseCards(
            mergeBranchCoursesWithSnapshot(
              Array.isArray(coursesResult?.value?.data) ? coursesResult.value.data : [],
              branchData?.id || branchData?.branchId || '',
            )
          )
        } else {
          setBranchCourseCards([])
        }
      })
      return
    }

    Promise.allSettled([getCurrentBranchProfile(), loadBranchCourses(), loadFacultyList()]).then(([branchResult, coursesResult]) => {
      if (!isMounted) return

      if (branchResult.status === 'fulfilled') {
        setBranchProfile(branchResult.value)
        setResolvedBranchRoleAccess(branchResult.value?.roleAccess || '')
      } else {
        const fallbackProfile = buildFallbackBranchProfile(user, session)
        setBranchProfile(fallbackProfile)
        setResolvedBranchRoleAccess(fallbackProfile?.roleAccess || '')
      }

      if (coursesResult.status === 'fulfilled') {
        setBranchCourseCards(
          mergeBranchCoursesWithSnapshot(
            Array.isArray(coursesResult.value?.data) ? coursesResult.value.data : [],
            branchResult.status === 'fulfilled'
              ? (branchResult.value?.id || branchResult.value?.branchId || '')
              : (branchProfile?.id || branchProfile?.branchId || ''),
          ),
        )
      } else {
        setBranchCourseCards([])
      }
    })

    return () => {
      isMounted = false
    }
  }, [admissionLead?.admissionContext, admissionLead?.id, admissionOnlyMode, branchData?.branchId, branchData?.id, isAuthenticated, loadBranchCourses, loadFacultyList, navigate, role, session, user])

  useEffect(() => {
    if (admissionOnlyMode) return undefined
    const scopeId = branchProfile?.id || branchProfile?.branchId || branchData?.id || branchData?.branchId || ''
    if (!scopeId) return undefined

    void loadBranchBatches(scopeId)
    return undefined
  }, [admissionOnlyMode, branchData?.branchId, branchData?.id, branchProfile?.branchId, branchProfile?.id, loadBranchBatches])

  useEffect(() => {
    const handleBranchBatchGroupsChanged = () => {
      const scopeId = branchProfile?.id || branchProfile?.branchId || branchData?.id || branchData?.branchId || ''
      void loadBranchBatches(scopeId)
    }

    window.addEventListener('cispro:branch-batch-groups-changed', handleBranchBatchGroupsChanged)

    return () => {
      window.removeEventListener('cispro:branch-batch-groups-changed', handleBranchBatchGroupsChanged)
    }
  }, [branchData?.branchId, branchData?.id, branchProfile?.branchId, branchProfile?.id, loadBranchBatches])

  useEffect(() => {
    const nextBranchId = branchProfile?.id || branchProfile?.branchId || branchData?.id || branchData?.branchId || null

    if (embeddedMode) {
      setImpersonateBranchId(nextBranchId)
      return () => {
        setImpersonateBranchId(null)
      }
    }

    if (role !== 'branch-admin') {
      setImpersonateBranchId(null)
      return undefined
    }

    setImpersonateBranchId(nextBranchId)

    return () => {
      setImpersonateBranchId(null)
    }
  }, [branchData, branchProfile, embeddedMode, role])

  useEffect(() => {
    if (!isProfileMenuOpen) return undefined

    const onPointerDown = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (profileMenuRef.current?.contains(target)) return
      setIsProfileMenuOpen(false)
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsProfileMenuOpen(false)
      }
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isProfileMenuOpen])

  useEffect(() => {
    if (!isNotificationMenuOpen) return undefined

    const onPointerDown = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (notificationMenuRef.current?.contains(target) || notificationDropdownRef.current?.contains(target)) return
      setIsNotificationMenuOpen(false)
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsNotificationMenuOpen(false)
        return
      }

      const scrollKeys = [' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown']
      const target = event.target
      if (scrollKeys.includes(event.key) && !(target instanceof Element && (notificationMenuRef.current?.contains(target) || notificationDropdownRef.current?.contains(target)))) {
        event.preventDefault()
      }
    }

    const preventBackgroundScroll = (event) => {
      const target = event.target
      if (target instanceof Element && (notificationMenuRef.current?.contains(target) || notificationDropdownRef.current?.contains(target))) return
      event.preventDefault()
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('wheel', preventBackgroundScroll, { passive: false })
    window.addEventListener('touchmove', preventBackgroundScroll, { passive: false })

    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('wheel', preventBackgroundScroll)
      window.removeEventListener('touchmove', preventBackgroundScroll)
    }
  }, [isNotificationMenuOpen])

  // Body scroll lock for notification dropdown
  useEffect(() => {
    if (typeof document === 'undefined') return undefined

    const { body, documentElement } = document
    const mainArea = document.querySelector('.main-area')
    const scrollX = window.scrollX
    const scrollY = window.scrollY
    const previousBodyOverflow = body.style.overflow
    const previousBodyOverscrollBehavior = body.style.overscrollBehavior
    const previousBodyPosition = body.style.position
    const previousBodyTop = body.style.top
    const previousBodyLeft = body.style.left
    const previousBodyRight = body.style.right
    const previousBodyWidth = body.style.width
    const previousHtmlOverflow = documentElement.style.overflow
    const previousHtmlOverscrollBehavior = documentElement.style.overscrollBehavior
    const previousMainAreaOverflow = mainArea?.style.overflow || ''
    const previousMainAreaOverscrollBehavior = mainArea?.style.overscrollBehavior || ''

    body.classList.toggle('branch-notification-menu-open', isNotificationMenuOpen)

    if (isNotificationMenuOpen) {
      body.style.overflow = 'hidden'
      body.style.overscrollBehavior = 'none'
      body.style.position = 'fixed'
      body.style.top = `-${scrollY}px`
      body.style.left = '0'
      body.style.right = '0'
      body.style.width = '100%'
      documentElement.style.overflow = 'hidden'
      documentElement.style.overscrollBehavior = 'none'
      if (mainArea) {
        mainArea.style.overflow = 'hidden'
        mainArea.style.overscrollBehavior = 'none'
      }
    }

    return () => {
      body.classList.remove('branch-notification-menu-open')
      body.style.overflow = previousBodyOverflow
      body.style.overscrollBehavior = previousBodyOverscrollBehavior
      body.style.position = previousBodyPosition
      body.style.top = previousBodyTop
      body.style.left = previousBodyLeft
      body.style.right = previousBodyRight
      body.style.width = previousBodyWidth
      documentElement.style.overflow = previousHtmlOverflow
      documentElement.style.overscrollBehavior = previousHtmlOverscrollBehavior
      if (mainArea) {
        mainArea.style.overflow = previousMainAreaOverflow
        mainArea.style.overscrollBehavior = previousMainAreaOverscrollBehavior
      }

      if (isNotificationMenuOpen) {
        window.scrollTo(scrollX, scrollY)
      }
    }
  }, [isNotificationMenuOpen])

  useEffect(() => {
    const unsubscribe = subscribeBranchCourseSnapshot(() => {
      clearBranchCourseListCache()
      void loadBranchCourses()
    })

    return unsubscribe
  }, [loadBranchCourses])

  useEffect(() => {
    const syncFacultyList = () => {
      void loadFacultyList()
    }

    window.addEventListener(FACULTY_RECORD_SYNC_EVENT, syncFacultyList)

    return () => {
      window.removeEventListener(FACULTY_RECORD_SYNC_EVENT, syncFacultyList)
    }
  }, [loadFacultyList])

  useEffect(() => {
    const unsubscribe = subscribeBranchInstallmentTemplateChanges(() => {
      void loadBranchInstallmentPlanOptions()
    })

    return unsubscribe
  }, [loadBranchInstallmentPlanOptions])

  useEffect(() => {
    const scheduleNotificationRefresh = (options = {}) => {
      if (branchNotificationsRefreshTimerRef.current) {
        window.clearTimeout(branchNotificationsRefreshTimerRef.current)
      }

      branchNotificationsRefreshTimerRef.current = window.setTimeout(() => {
        branchNotificationsRefreshTimerRef.current = null
        void loadBranchNotifications({ force: options?.force === true })
      }, 250)
    }

    const initialScope = embeddedMode
      ? String(branchData?.id || branchData?.branchId || branchProfile?.id || branchProfile?.branchId || '').trim().toLowerCase()
      : String(user?.id || user?.email || '').trim().toLowerCase()
    if (initialScope && branchNotificationsInitialScopeRef.current !== initialScope) {
      branchNotificationsInitialScopeRef.current = initialScope
      void loadBranchNotifications()
    }

    const handleFocus = () => {
      scheduleNotificationRefresh()
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        scheduleNotificationRefresh()
      }
    }

    window.addEventListener('focus', handleFocus)
    const handleLeadNotificationUpdated = () => scheduleNotificationRefresh({ force: true })

    window.addEventListener('lead-notification-updated', handleLeadNotificationUpdated)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('lead-notification-updated', handleLeadNotificationUpdated)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (branchNotificationsRefreshTimerRef.current) {
        window.clearTimeout(branchNotificationsRefreshTimerRef.current)
        branchNotificationsRefreshTimerRef.current = null
      }
    }
  }, [branchData?.branchId, branchData?.id, branchProfile?.branchId, branchProfile?.id, embeddedMode, loadBranchNotifications, user?.email, user?.id])

  useEffect(() => {
    const refresh = () => { void loadBranchNotifications({ force: true }) }
    const unsubscribeReady = subscribeEvent(BRANCH_ADMIN_CONNECTION_READY_EVENT, refresh)
    const unsubscribeCreated = subscribeEvent('notification.created', refresh)
    const unsubscribeUpdated = subscribeEvent('notification.updated', refresh)
    const unsubscribeRead = subscribeEvent('notification.read', refresh)
    return () => {
      unsubscribeReady?.()
      unsubscribeCreated?.()
      unsubscribeUpdated?.()
      unsubscribeRead?.()
    }
  }, [loadBranchNotifications, subscribeEvent])
  // The branch dashboard and notifications page share this component. When
  // navigation changes only the section, the component is not remounted, so
  // fetch the latest report/login/edit notifications whenever Notifications
  // becomes the active section.
  const wasNotificationsSectionRef = useRef(activeSection === 'notifications')
  useEffect(() => {
    const enteredNotifications = activeSection === 'notifications' && !wasNotificationsSectionRef.current
    wasNotificationsSectionRef.current = activeSection === 'notifications'
    if (enteredNotifications) void loadBranchNotifications({ force: true })
  }, [activeSection, loadBranchNotifications])

  useEffect(() => {
    if (!openCourseActionMenuId) return undefined

    const onPointerDown = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return

      // Check if click is on the action menu or action button
      if (target.closest('.branch-course-actions-menu')) return
      if (target.closest('.branch-course-actions-button')) return

      setOpenCourseActionMenuId('')
      setCourseActionMenuPosition({ top: 0, left: 0 })
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpenCourseActionMenuId('')
        setCourseActionMenuPosition({ top: 0, left: 0 })
      }
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [openCourseActionMenuId])

  const openLogoutConfirm = () => {
    setIsProfileMenuOpen(false)
    setLogoutError('')
    setIsLogoutConfirmOpen(true)
  }

  const closeLogoutConfirm = () => {
    if (logoutLoading) return
    setIsLogoutConfirmOpen(false)
    setLogoutError('')
  }


  const openAssignFacultyModal = (course) => {
    setAssignFacultyCourse(course)
    setSelectedFacultyIds(
      Array.isArray(course?.assignedFaculty)
        ? course.assignedFaculty.map((faculty) => String(faculty.id))
        : []
    )

    setOpenCourseActionMenuId('')
    setCourseActionMenuPosition({ top: 0, left: 0 })
    setAssignFacultyPage(1)
    setIsAssignFacultyOpen(true)
    loadFacultyList()
  }

  const closeAssignFacultyModal = () => {
    setIsAssignFacultyOpen(false)
    setAssignFacultyCourse(null)
    setSelectedFacultyIds([])
    setAssignFacultyPage(1)
  }

  const toggleFacultySelection = (facultyId) => {
    setSelectedFacultyIds((current) =>
      current.includes(facultyId)
        ? current.filter((id) => id !== facultyId)
        : [...current, facultyId]
    )
  }

  const handleAssignFaculty = async () => {
    if (!assignFacultyCourse) return

    try {
      setIsAssignFacultySaving(true)
      setCourseActionError('')

      const updatedCourse = await assignFacultyToBranchCourse(
        assignFacultyCourse.id,
        selectedFacultyIds,
      )

      const assignedFaculty = Array.isArray(updatedCourse?.assignedFaculty)
        ? updatedCourse.assignedFaculty
        : facultyList.filter((faculty) => selectedFacultyIds.includes(faculty.id))

      const normalizedAssignedFaculty = assignedFaculty
        .map((faculty) => {
          const id = String(faculty?.id || faculty?.facultyId || faculty?.facultyUserId || '').trim()
          const name = String(faculty?.name || faculty?.facultyName || '').trim()

          if (!id && !name) return null

          return {
            id: id || name,
            name: name || id,
          }
        })
        .filter(Boolean)

      const nextCourseCards = branchCourseCards.map((course) =>
        String(course.id || '').trim() === String(assignFacultyCourse.id || '').trim()
          ? {
              ...course,
              ...updatedCourse,
              assignedFaculty: normalizedAssignedFaculty,
            }
          : course,
      )

      setBranchCourseCards(nextCourseCards)
      saveBranchCourseSnapshot(nextCourseCards)

      await Promise.all([
        loadBranchCourses(),
        loadFacultyList(),
      ])

      setAssignFacultySuccess({
        courseName: updatedCourse?.name || assignFacultyCourse?.name || 'Course',
        facultyNames: normalizedAssignedFaculty.map((f) => f.name).filter(Boolean),
      })

      closeAssignFacultyModal()
    } catch (error) {
      setCourseActionError(apiErrorMessage(error, 'Unable to assign faculty right now.'))
    } finally {
      setIsAssignFacultySaving(false)
    }
  }


  const openCourseActionMenu = (button) => {
    if (courseActionCloseTimer.current) {
      clearTimeout(courseActionCloseTimer.current)
    }

    const rect = button.getBoundingClientRect()
    const menuWidth = 140
    const menuHeight = 110
    const gap = 8

    let left = rect.right - menuWidth
    let top = rect.bottom + gap

    if (left < 8) {
      left = 8
    }

    if (left + menuWidth > window.innerWidth - 8) {
      left = window.innerWidth - menuWidth - 8
    }

    if (top + menuHeight > window.innerHeight - 8) {
      top = rect.top - menuHeight - gap
    }

    if (top < 8) {
      top = 8
    }

    setCourseActionMenuPosition({ top, left })
  }

  const openStudentActionMenu = (button) => {
    if (studentActionMenuCloseTimerRef.current) {
      clearTimeout(studentActionMenuCloseTimerRef.current)
      studentActionMenuCloseTimerRef.current = null
    }

    const rect = button.getBoundingClientRect()
    const menuWidth = 170
    const menuHeight = 180
    const gap = 8

    let left = rect.right - menuWidth
    let top = rect.bottom + gap

    if (left < 8) {
      left = 8
    }

    if (left + menuWidth > window.innerWidth - 8) {
      left = window.innerWidth - menuWidth - 8
    }

    if (top + menuHeight > window.innerHeight - 8) {
      top = rect.top - menuHeight - gap
    }

    if (top < 8) {
      top = 8
    }

    setStudentActionMenuPosition({ top, left })
  }

  const enterStudentActionMenuArea = () => {
    studentActionMenuHoverCountRef.current += 1
    if (studentActionMenuCloseTimerRef.current) {
      clearTimeout(studentActionMenuCloseTimerRef.current)
      studentActionMenuCloseTimerRef.current = null
    }
  }

  const leaveStudentActionMenuArea = () => {
    studentActionMenuHoverCountRef.current = Math.max(0, studentActionMenuHoverCountRef.current - 1)

    if (studentActionMenuHoverCountRef.current > 0) {
      return
    }

    if (studentActionMenuCloseTimerRef.current) {
      clearTimeout(studentActionMenuCloseTimerRef.current)
    }

    studentActionMenuCloseTimerRef.current = window.setTimeout(() => {
      if (studentActionMenuHoverCountRef.current > 0) return
      setStudentActionMenuId('')
      setStudentActionMenuPosition({ top: 0, left: 0 })
      studentActionMenuCloseTimerRef.current = null
    }, 360)
  }

  const openStudentViewDrawer = (student) => {
    if (studentActionMenuCloseTimerRef.current) {
      clearTimeout(studentActionMenuCloseTimerRef.current)
    }

    studentActionMenuHoverCountRef.current = 0
    setStudentActionMenuId('')
    setStudentActionMenuPosition({ top: 0, left: 0 })
    // Clear any pending sidebar selection before switching to the detail route.
    // Otherwise the previous `students` section can win for one render.
    setRequestedSidebarSection('')
    const studentKey = student?.studentId || student?.id || student?._id || ''
    if (embeddedMode) {
      navigate({ pathname: location.pathname, search: `?section=student-360&student=${encodeURIComponent(studentKey)}` })
    } else {
      navigate(`/branch-dashboard/students/${encodeURIComponent(studentKey)}`)
    }
  }

  const openStudentPaymentDetails = (student) => {
    if (studentActionMenuCloseTimerRef.current) {
      clearTimeout(studentActionMenuCloseTimerRef.current)
    }

    studentActionMenuHoverCountRef.current = 0
    setStudentActionMenuId('')
    setStudentActionMenuPosition({ top: 0, left: 0 })
    setRequestedSidebarSection('')
    const studentKey = student?.studentId || student?.id || student?._id || ''
    if (embeddedMode) {
      navigate({ pathname: location.pathname, search: `?section=student-360&student=${encodeURIComponent(studentKey)}#payments` })
    } else {
      navigate(`/branch-dashboard/students/${encodeURIComponent(studentKey)}#payments`)
    }
  }

  const openRecordPaymentConfirmation = (student, courseRow = null) => {
    if (studentActionMenuCloseTimerRef.current) {
      clearTimeout(studentActionMenuCloseTimerRef.current)
    }

    studentActionMenuHoverCountRef.current = 0
    const paymentStudent = courseRow ? {
      ...student,
      ...(courseRow.entry || {}),
      // A course-enrollment row may have its own `id`; payment APIs need the
      // parent BranchStudent database id, never the enrollment id.
      id: student?.id || student?.branchStudentId || student?._recordId || student?.recordId || '',
      branchStudentId: student?.branchStudentId || student?.id || student?._recordId || student?.recordId || '',
      studentId: student?.studentId || '',
      courseId: courseRow.courseId || courseRow.entry?.courseId || '',
      courseName: courseRow.courseName || courseRow.entry?.courseName || '',
      courseAmount: courseRow.amount,
      finalFee: courseRow.amount,
      totalAmount: courseRow.amount,
      afterDiscount: courseRow.amount,
      totalCourseFee: courseRow.amount,
      paymentCourseScoped: true,
      paymentCourseId: courseRow.courseId || courseRow.entry?.courseId || '',
      installmentSchedule: (courseRow.rowInstallments || []).map((installment) => ({
        ...installment,
        installmentNumber: installment.paymentInstallmentNumber || installment.installmentNumber || installment.number,
      })),
    } : student
    const paymentSummary = computeBranchStudentPaymentSummary(paymentStudent)
    setStudentActionMenuId('')
    setStudentActionMenuPosition({ top: 0, left: 0 })
    setPendingRecordPaymentStudent({ ...paymentStudent, paymentSummary })
  }

  const resetPaymentsView = () => {
    setRecordPaymentStudent(null)
    setShowPaymentHistory(false)
  }

  const confirmRecordPayment = () => {
    if (!pendingRecordPaymentStudent) return
    const student = pendingRecordPaymentStudent
    setPendingRecordPaymentStudent(null)
    setShowPaymentHistory(false)
    setRecordPaymentStudent(student)
    goToBranchSection('payments')
  }

  const handleConfirmLogout = async (mode = 'return') => {
    if (logoutLoading) return
    setLogoutLoading(true)
    setLogoutError('')
    try {
      if (isBranchAdminWorkLogEnabled) {
        const isWorkLogAlreadyFinal = ['WORKLOG_COMPLETED', 'AUTO_CLOSED'].includes(String(branchWorkLogStatus?.status || ''))
        if (mode === 'done' && !isWorkLogAlreadyFinal) {
          try {
            await logoutBranchAdminAttendance({ logoutReason: 'Work Log completed for today' })
          } catch (error) {
            const message = String(error?.body?.message || error?.message || '')
            if (!/no active branch admin work log session|already completed|already closed/i.test(message)) throw error
          }
        }
        await logoutBranchAdminWebsite()
      }
      if (embeddedMode) {
        clearPersistedSuperAdminEmbeddedView()
        setImpersonateBranchId(null)
        setImpersonateSalesAdminId(null)
      }
      setIsLogoutConfirmOpen(false)
      setIsProfileMenuOpen(false)
      await signOut()
      navigate('/login', { replace: true })
    } catch (error) {
      setLogoutError(error?.body?.message || error?.message || 'Unable to complete logout. Please try again.')
    } finally {
      setLogoutLoading(false)
    }
  }

  const branchTitle = branchProfile?.branchName || 'Branch Dashboard'
  const branchAdmin = branchProfile?.branchAdminName || user?.name || 'Branch Admin'
  const branchAdminDisplay = formatBranchAdminDisplayName(branchAdmin)
  const branchEmail = branchProfile?.branchEmail || user?.email || 'branch@example.com'
  const branchScope = useMemo(
    () => ({
      id: String(branchProfile?.id || branchProfile?.branchId || '').trim(),
      branchId: String(branchProfile?.branchId || branchProfile?.id || '').trim(),
      branchEmail: String(branchProfile?.branchEmail || user?.email || '').trim().toLowerCase(),
    }),
    [branchProfile?.branchEmail, branchProfile?.branchId, branchProfile?.id, user?.email],
  )
  const currentBranchUserId = String(
    user?.id ||
    user?.userId ||
    session?.user?.id ||
    session?.user?.userId ||
    branchProfile?.adminUserId ||
    branchData?.adminUserId ||
    '',
  ).trim()
  const branchLocation = branchProfile?.branchAddress || 'Assigned location'
  const mustResetPassword = Boolean(
    session?.user?.mustResetPassword ??
    user?.mustResetPassword ??
    branchProfile?.mustResetPassword,
  )
  const normalizedBranchNotifications = useMemo(
    () => {
      const seenFacultyLoginNotifications = new Set()
      const seenNotificationIds = new Set()
      const importedCompletedStudentIds = new Set(
        branchStudents
          .filter((student) => isUploadedCompletedStudentReportRecord(student))
          .flatMap((student) => [student?.studentId, student?.id])
          .map((value) => String(value || '').trim().toLowerCase())
          .filter(Boolean),
      )
      const activeBranchStudentIds = new Set(
        branchStudents
          .flatMap((student) => [student?.studentId, student?.id])
          .map((value) => String(value || '').trim().toLowerCase())
          .filter(Boolean),
      )
      const hasBranchStudentSnapshot = !isBranchStudentsLoading
      return branchNotificationRecords
        .map(normalizeBranchNotification)
        .filter(
          (notification) => {
            const kind = String(notification.kind || '').trim().toLowerCase()
            const isCurrentBranchLeadImport = kind === 'lead-import-assigned' && (
              doesBranchNotificationBelongToBranch(notification, branchScope) ||
              (String(notification.targetUserId || '').trim() === currentBranchUserId &&
                !String(notification.targetBranchId || notification.branchId || '').trim() &&
                !String(notification.targetBranchEmail || '').trim())
            )

            return (
            !(kind === 'branch-progress-status'
              && importedCompletedStudentIds.has(String(notification.studentId || '').trim().toLowerCase())) &&
            !(kind === 'branch-progress-status'
              && hasBranchStudentSnapshot
              && !activeBranchStudentIds.has(String(notification.studentId || '').trim().toLowerCase())) &&
            !isProgressGeneratedCourseModuleNotification(notification) &&
            kind !== 'branch-login' && (
              String(notification.kind || '').startsWith('branch-') ||
              String(notification.kind || '').startsWith('faculty-') ||
              String(notification.kind || '').startsWith('course-edit-') ||
              kind === 'sales-crm-admission' ||
              kind === 'sales-crm-batch-request' ||
              ['account-role-updated', 'email-changed', 'branch-admin-replaced', 'sales-admin-branch-transfer', 'sales-admin-lead-handover'].includes(kind) ||
              (String(notification.targetUserId || '').trim() === currentBranchUserId && kind !== 'lead-import-assigned') ||
              ['lead-follow-up-due', 'lead-follow-up-overdue', 'lead-follow-up-scheduled'].includes(kind) ||
              isCurrentBranchLeadImport ||
              (hasLeadManagementAccess && ['sales-crm-monthly-report', 'pending-student-admission-reminder', 'sales-crm-batch-request-update', 'lead-import-completed'].includes(kind)) ||
              (kind === 'sequential-course-scheduling-required' ||
                String(notification.kind || '').startsWith('student-'))
            )
          )
        })
        .filter((notification) => {
          if (!hasLeadManagementAccess) return true
          const salesNotificationKinds = new Set([
            'lead-follow-up-due',
            'lead-follow-up-overdue',
            'lead-follow-up-scheduled',
            'sales-crm-monthly-report',
            'pending-student-admission-reminder',
            'sales-crm-batch-request-update',
            'lead-import-assigned',
            'lead-import-completed',
          ])
          const kind = String(notification.kind || '').trim()
          if (kind === 'lead-import-assigned') {
            return doesBranchNotificationBelongToBranch(notification, branchScope) ||
              (String(notification.targetUserId || '').trim() === currentBranchUserId &&
                !String(notification.targetBranchId || notification.branchId || '').trim() &&
                !String(notification.targetBranchEmail || '').trim())
          }
          return !salesNotificationKinds.has(kind) || String(notification.targetUserId || '').trim() === currentBranchUserId
        })
        .filter((notification) => {
          const kind = String(notification.kind || '').trim()
          const followUpKinds = ['lead-follow-up-scheduled', 'lead-follow-up-due', 'lead-follow-up-overdue']
          if (!followUpKinds.includes(kind)) return true
          return String(notification.targetUserId || '').trim() === currentBranchUserId
        })
        // The API is already tenant-scoped. Keep sequential scheduling alerts
        // visible even for legacy rows that were saved before branch IDs were
        // normalized to the canonical branch primary key.
        .filter((notification) => (
          (String(notification.kind || '').trim() === 'lead-import-assigned' && (
            doesBranchNotificationBelongToBranch(notification, branchScope) ||
            (String(notification.targetUserId || '').trim() === currentBranchUserId &&
              !String(notification.targetBranchId || notification.branchId || '').trim() &&
              !String(notification.targetBranchEmail || '').trim())
          )) ||
          String(notification.kind || '').trim() === 'sequential-course-scheduling-required' ||
          String(notification.targetUserId || '').trim() === currentBranchUserId ||
          doesBranchNotificationBelongToBranch(notification, branchScope)
        ))
        .filter((notification) => {
          const kind = String(notification.kind || '').trim()
          if (kind !== 'branch-faculty-login') return true

          const facultyKey = [
            notification.facultyId,
            notification.facultyEmail,
            notification.facultyName,
          ].map((value) => String(value || '').trim().toLowerCase()).find(Boolean)

          if (!facultyKey) return true

          const dedupeKey = 'faculty-login:' + facultyKey
          if (seenFacultyLoginNotifications.has(dedupeKey)) return false
          seenFacultyLoginNotifications.add(dedupeKey)
          return true
        })
        .filter((notification) => {
          // The notification id is the database record identity. Do not
          // collapse course-edit rows by title, kind or request marker: two
          // different courses can legitimately have identical titles and
          // messages, and both records must remain visible.
          const notificationId = String(notification.id || '').trim()
          if (!notificationId) return true
          if (seenNotificationIds.has(notificationId)) return false
          seenNotificationIds.add(notificationId)
          return true
        })
        .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
    },
    [branchNotificationRecords, branchScope, branchStudents, currentBranchUserId, hasLeadManagementAccess, isBranchStudentsLoading],
  )

  useEffect(() => {
    const storedNotifications = loadNotifications()
    const databaseOnlyNotifications = storedNotifications.filter(
      (notification) => String(notification.kind || '').trim().toLowerCase() !== 'branch-progress-status',
    )
    if (databaseOnlyNotifications.length !== storedNotifications.length) {
      saveNotifications(databaseOnlyNotifications, { emit: false })
    }
  }, [])
  const branchNotificationSections = useMemo(
    () => {
      const searchTerm = branchNotificationSearch.trim().toLowerCase()
      const now = new Date()
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      const shiftDateKey = (dateKey, days) => {
        const date = new Date(`${dateKey}T00:00:00`)
        date.setDate(date.getDate() + days)
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      }
      const dateRange = branchNotificationDatePreset === 'custom'
        ? { from: branchNotificationFromDate, to: branchNotificationToDate }
        : branchNotificationDatePreset === 'today'
          ? { from: todayKey, to: todayKey }
          : branchNotificationDatePreset === 'yesterday'
            ? { from: shiftDateKey(todayKey, -1), to: shiftDateKey(todayKey, -1) }
            : branchNotificationDatePreset === 'last7days'
              ? { from: shiftDateKey(todayKey, -6), to: todayKey }
              : { from: `${todayKey.slice(0, 7)}-01`, to: todayKey }

      const filteredNotifications = normalizedBranchNotifications.filter((item) => {
        const notificationDate = new Date(item.createdAt)
        const matchesSearch = !searchTerm || [
          item.title,
          item.message,
          item.kind,
          item.categoryLabel,
          item.actionLabel,
          item.facultyName,
          item.facultyEmail,
          item.courseName,
          item.courseCode,
          item.studentId,
          item.studentName,
          item.requestTitle,
          item.requestReason,
          item.requestDescription,
          item.statusLabel,
          item.summary,
        ].some((value) => String(value || '').toLowerCase().includes(searchTerm))

        const notificationKey = Number.isNaN(notificationDate.getTime()) ? '' : `${notificationDate.getFullYear()}-${String(notificationDate.getMonth() + 1).padStart(2, '0')}-${String(notificationDate.getDate()).padStart(2, '0')}`
        const matchesDate = branchNotificationDatePreset === 'all' || (
          dateRange.from && dateRange.to && notificationKey >= dateRange.from && notificationKey <= dateRange.to
        )

        const matchesStatus =
          branchNotificationStatusFilter === 'all' ||
          (branchNotificationStatusFilter === 'unread' ? item.unread : !item.unread)

        return matchesSearch && matchesDate && matchesStatus
      })

      filteredNotifications.sort((left, right) => {
        const leftTime = Date.parse(left.createdAt || '') || 0
        const rightTime = Date.parse(right.createdAt || '') || 0
        return branchNotificationSort === 'oldest' ? leftTime - rightTime : rightTime - leftTime
      })

      return groupByDate(filteredNotifications)
    },
    [
      branchNotificationDatePreset,
      branchNotificationFromDate,
      branchNotificationToDate,
      branchNotificationSearch,
      branchNotificationSort,
      branchNotificationStatusFilter,
      normalizedBranchNotifications,
    ],
  )
  const branchNotificationPageSize = 10
  const branchNotificationRows = useMemo(
    () => branchNotificationSections.flatMap((section) => section.items.map((item) => ({
      sectionLabel: section.label,
      item,
    }))),
    [branchNotificationSections],
  )
  const branchNotificationTotalPages = Math.max(1, Math.ceil(branchNotificationRows.length / branchNotificationPageSize))
  const safeBranchNotificationPage = Math.min(branchNotificationPage, branchNotificationTotalPages)
  const paginatedBranchNotificationRows = useMemo(
    () => branchNotificationRows.slice(
      (safeBranchNotificationPage - 1) * branchNotificationPageSize,
      safeBranchNotificationPage * branchNotificationPageSize,
    ),
    [branchNotificationRows, safeBranchNotificationPage],
  )
  const paginatedBranchNotificationSections = useMemo(() => {
    const groups = new Map()
    paginatedBranchNotificationRows.forEach(({ sectionLabel, item }) => {
      if (!groups.has(sectionLabel)) groups.set(sectionLabel, [])
      groups.get(sectionLabel).push(item)
    })
    return [...groups.entries()].map(([label, items]) => ({ label, items }))
  }, [paginatedBranchNotificationRows])


  const branchNotificationItems = normalizedBranchNotifications
  const branchUnreadNotificationCount = useMemo(
    () => Number.isFinite(branchNotificationMeta.unreadCount)
      ? branchNotificationMeta.unreadCount
      : normalizedBranchNotifications.filter((item) => item.unread && !item.dropdownViewed).length,
    [branchNotificationMeta.unreadCount, normalizedBranchNotifications],
  )
  const branchPageUnreadNotificationCount = useMemo(
    () => Number.isFinite(branchNotificationMeta.unreadCount)
      ? branchNotificationMeta.unreadCount
      : normalizedBranchNotifications.filter((item) => item.unread).length,
    [branchNotificationMeta.unreadCount, normalizedBranchNotifications],
  )
  const unreadDiscontinuationNotificationCount = useMemo(
    () => normalizedBranchNotifications.filter(
      (item) => item.unread && String(item.kind || '').trim() === 'student-discontinuation',
    ).length,
    [normalizedBranchNotifications],
  )

  useEffect(() => {
    if (activeSection !== 'discontinuations') return undefined
    const unreadIds = normalizedBranchNotifications
      .filter((item) => item.unread && String(item.kind || '').trim() === 'student-discontinuation')
      .map((item) => item.id)
      .filter(Boolean)
    if (!unreadIds.length) return undefined

    branchNotificationsMutationVersionRef.current += 1
    void request('/notifications/mark-read', {
      method: 'PATCH',
      body: JSON.stringify({ notificationIds: unreadIds }),
    }).then((response) => {
      setBranchNotificationMeta((current) => ({ ...current, unreadCount: Number(response?.data?.unreadCount ?? current.unreadCount) }))
      const ids = new Set(unreadIds.map(String))
      setBranchNotificationRecords((current) => current.map((item) => (
        ids.has(String(item.id))
          ? { ...item, read: true, dropdownViewed: true }
          : item
      )))
    }).catch((error) => {
      console.error('Failed to mark discontinuation notifications as read:', error)
    })
    return undefined
  }, [activeSection, normalizedBranchNotifications])
  const branchNotificationPreviewItems = useMemo(
    // The header dropdown is an unread view. The Notifications page still
    // owns the All/Read tabs; keeping read rows out of this preview prevents
    // a post-Mark-All refresh from making old rows look unread again.
    () => normalizedBranchNotifications.filter((item) => item.unread && !item.dropdownViewed).slice(0, 2),
    [normalizedBranchNotifications],
  )
  const branchNotificationTotalCount = Number.isFinite(branchNotificationMeta.total)
    ? branchNotificationMeta.total
    : branchNotificationItems.length
  const openResetPassword = () => {
    setIsProfileMenuOpen(false)
    navigate('/reset-password?branchReset=1')
  }

  const openForgotPassword = () => {
    setIsProfileMenuOpen(false)
    const suffix = branchEmail ? `?email=${encodeURIComponent(branchEmail)}` : ''
    navigate(`/forgot-password${suffix}`)
  }

  const openProfile = () => {
    setIsProfileMenuOpen(false)
    goToBranchSection('profile')
  }

  const openBranchNotifications = async () => {
    setIsNotificationMenuOpen(false)
    goToBranchSection('notifications')
  }
  const markBranchNotificationRead = async (notification) => {
    const notificationId = String(notification?.id || '')

    if (notificationId) {
      try {
        branchNotificationsMutationVersionRef.current += 1
        const response = await request('/notifications/mark-read', {
          method: 'PATCH',
          body: JSON.stringify({ notificationIds: [notificationId] }),
        })
        setBranchNotificationMeta((current) => ({ ...current, unreadCount: Number(response?.data?.unreadCount ?? current.unreadCount) }))
        setBranchNotificationRecords((current) =>
          current.map((item) =>
            String(item.id) === notificationId
              ? { ...item, read: true, dropdownViewed: true }
              : item,
          ),
        )
      } catch (error) {
        console.error('Failed to sync branch notification read state:', error)
      }
    }
  }

  // Existing request actions continue to open their related workspace after
  // Accept/Reject; the card View action uses the modal handler below.
  const openBranchNotificationTarget = async (notification) => {
    // Marking a notification read is a side effect, not a navigation
    // prerequisite. Start it without delaying the destination page.
    void markBranchNotificationRead(notification)
    const notificationKind = String(notification?.kind || '').trim().toLowerCase()
    setIsNotificationMenuOpen(false)
    const requestDescription = String(notification?.requestDescription || '').trim()

    if (notificationKind.startsWith('course-edit-') || notificationKind.startsWith('branch-course-edit-')) {
      goToBranchSection('faculty-edit-requests')
      return
    }
    if (notificationKind === 'faculty-report-shared') {
      goToBranchSection('exams-results')
      return
    }
    if (notificationKind === 'faculty-course-assigned' || notificationKind.startsWith('course-')) {
      goToBranchSection('courses')
      return
    }
    if (notificationKind === 'faculty-skill-completed' || notificationKind === 'faculty-skill-overdue') {
      goToBranchSection('faculty-skills')
      return
    }
    if (notificationKind === 'institute-leave') {
      goToBranchSection('institute-leave')
      return
    }
    if (notificationKind.includes('payment') || notificationKind.includes('installment') || notificationKind.includes('fee')) {
      goToBranchSection('payments')
      return
    }
    if (notificationKind === 'student-motivation' || notificationKind === 'student-discontinuation' || notificationKind.startsWith('student-')) {
      goToBranchSection(notificationKind === 'student-discontinuation' ? 'discontinuations' : 'students')
      return
    }
    if (notificationKind === 'sales-crm-admission' || requestDescription.startsWith('BRANCH_STUDENT:')) {
      const studentKey = requestDescription.replace(/^BRANCH_STUDENT:/, '').trim().toLowerCase()
      goToBranchSection('students')
      const student = branchStudents.find((record) => [record.studentId, record.id, record._id].some((value) => String(value || '').trim().toLowerCase() === studentKey))
      if (student) window.setTimeout(() => { void openViewStudentForm(student) }, 0)
      return
    }
    if (notificationKind === 'sales-crm-batch-request') {
      goToBranchSection('batches')
      return
    }
    if (notificationKind === 'sales-crm-monthly-report') {
      goToBranchSection('sales-crm-reports')
      return
    }
    if (notificationKind === 'branch-faculty-login' || notificationKind === 'faculty-login') {
      goToBranchSection('faculty')
      return
    }
    if (notificationKind === 'sales-admin-login' || notificationKind === 'account-role-updated' || notificationKind === 'email-changed' || notificationKind === 'branch-admin-replaced') {
      goToBranchSection(notificationKind === 'sales-admin-login' ? 'sales-admin-directory' : 'profile')
      return
    }
    if (notificationKind.includes('lead') || notificationKind.startsWith('sales-crm-')) {
      goToBranchSection(notificationKind.includes('admission') ? 'admissions' : 'lead-management')
      return
    }
    if (['sales-admin-branch-transfer', 'sales-admin-lead-handover'].includes(notificationKind)) {
      goToBranchSection(notificationKind === 'sales-admin-branch-transfer' ? 'sales-admin-directory' : 'lead-management')
      return
    }
    if (notificationKind === 'lead-import-assigned' && requestDescription.startsWith('LEAD_IMPORT_DEADLINE_UPDATED:')) {
      const [, batchId, , salesAdminIds = ''] = requestDescription.split(':')
      const salesAdminId = salesAdminIds.split(',').map((value) => value.trim()).find(Boolean)
      if (salesAdminId && batchId) goToBranchSection('sales-admin-directory', { adminId: salesAdminId, batchId })
      else goToBranchSection('lead-management')
      return
    }
    if (notificationKind === 'student-discontinuation' || requestDescription.startsWith('DISCONTINUATION_') || requestDescription.startsWith('MOTIVATION_')) {
      goToBranchSection('discontinuations')
      return
    }
    if (notificationKind === 'faculty-leave-request' && requestDescription === 'SALES_ADMIN_LEAVE') {
      goToBranchSection('sales-admin-leave-requests')
      return
    }
    if (notificationKind === 'faculty-leave-request') {
      goToBranchSection('faculty-leave')
      window.setTimeout(() => window.dispatchEvent(new Event('open-faculty-leave-requests')), 0)
      return
    }
    goToBranchSection('notifications')
  }

  const viewBranchNotificationDetails = (notification) => {
    const notificationId = String(notification?.id || notification?.requestId || '').trim()
    if (processingBranchNotification.id === notificationId && processingBranchNotification.action === 'view') return
    setProcessingBranchNotification({ id: notificationId, action: 'view' })
    void openBranchNotificationTarget(notification).finally(() => {
      setProcessingBranchNotification((current) => current.id === notificationId && current.action === 'view' ? { id: '', action: '' } : current)
    })
  }
  const reviewStudentDiscontinuationNotification = async (notification, decision) => {
    setDiscontinuationReview(notification)
    setDiscontinuationOutcome(decision === 'REJECT' ? 'REJECT' : 'DISCONTINUE')
    setDiscontinuationNote('')
    setDiscontinuationFollowUpDate('')
  }

  const submitStudentDiscontinuationOutcome = async (event) => {
    event.preventDefault()
    const notification = discontinuationReview
    const description = String(notification?.requestDescription || '').trim()
    const requestId = description.startsWith('DISCONTINUATION_REQUEST:')
      ? description.slice('DISCONTINUATION_REQUEST:'.length).trim()
      : ''
    const motivationPrefix = description.startsWith('MOTIVATION_FOLLOW_UP:')
      ? 'MOTIVATION_FOLLOW_UP:'
      : description.startsWith('MOTIVATION_CONTINUE_ABSENT:')
        ? 'MOTIVATION_CONTINUE_ABSENT:'
        : ''
    const motivationParts = motivationPrefix
      ? description.slice(motivationPrefix.length).split(':')
      : []
    const motivationStudentId = String(motivationParts[0] || '').trim()
    const isMotivationReview = Boolean(motivationStudentId)
    if ((!requestId && !isMotivationReview) || !discontinuationNote.trim() && ['REJECT', 'DISCONTINUE'].includes(discontinuationOutcome)) return
    if (isMotivationReview && discontinuationOutcome === 'CONTINUE' && !discontinuationFollowUpDate) return

    setIsDiscontinuationReviewSaving(true)
    try {
      const endpoint = isMotivationReview
        ? '/student-discontinuation/motivation/' + encodeURIComponent(motivationStudentId) + '/branch-review'
        : '/student-discontinuation/' + encodeURIComponent(requestId) + '/branch-review'
      await request(endpoint, {
        method: 'PATCH',
        body: JSON.stringify({
          decision: discontinuationOutcome,
          note: discontinuationNote.trim(),
          nextFollowUpDate: discontinuationFollowUpDate,
          motivationDescription: isMotivationReview ? description : undefined,
        }),
      })
      setDiscontinuationReview(null)
      await Promise.allSettled([
        loadApprovedDiscontinuationRequests({ force: true }),
        loadBranchNotifications({ force: true }),
      ])
    } catch (error) {
      console.error('Failed to review student discontinuation request:', error)
    } finally {
      setIsDiscontinuationReviewSaving(false)
    }
  }

  const resolveCourseEditRequestId = async (notification) => {
    const directRequestId = String(notification?.requestId || '').trim()
    if (directRequestId) return directRequestId

    const courseId = String(notification?.courseId || '').trim()
    const courseCode = String(notification?.courseCode || '').trim().toLowerCase()
    const courseName = String(notification?.courseName || '').trim().toLowerCase()
    const facultyId = String(notification?.facultyId || '').trim()
    const facultyEmail = String(notification?.facultyEmail || '').trim().toLowerCase()
    const facultyName = String(notification?.facultyName || '').trim().toLowerCase()

    const response = await listCourseEditRequests({ page: 1, limit: 100 })
    const requests = Array.isArray(response?.data) ? response.data : []

    const matches = requests.filter((requestItem) => {
      const requestCourseId = String(requestItem?.branchCourseId || requestItem?.courseId || '').trim()
      const requestCourseCode = String(requestItem?.courseCode || '').trim().toLowerCase()
      const requestCourseName = String(requestItem?.courseName || '').trim().toLowerCase()
      const requestFacultyId = String(requestItem?.facultyId || requestItem?.facultyUserId || '').trim()
      const requestFacultyEmail = String(requestItem?.facultyEmail || '').trim().toLowerCase()
      const requestFacultyName = String(requestItem?.facultyName || '').trim().toLowerCase()

      const courseChecks = [
        courseId && requestCourseId ? requestCourseId === courseId : null,
        courseCode && requestCourseCode ? requestCourseCode === courseCode : null,
        courseName && requestCourseName ? requestCourseName === courseName : null,
      ].filter((value) => value !== null)

      const facultyChecks = [
        facultyId && requestFacultyId ? requestFacultyId === facultyId : null,
        facultyEmail && requestFacultyEmail ? requestFacultyEmail === facultyEmail : null,
        facultyName && requestFacultyName ? requestFacultyName === facultyName : null,
      ].filter((value) => value !== null)

      const hasCourseCriteria = courseChecks.length > 0
      const hasFacultyCriteria = facultyChecks.length > 0
      const courseMatches = !hasCourseCriteria || courseChecks.some(Boolean)
      const facultyMatches = !hasFacultyCriteria || facultyChecks.some(Boolean)

      return courseMatches && facultyMatches
    })

    const sortedMatches = matches.sort(
      (left, right) => new Date(right.updatedAt || right.requestedAt || right.createdAt || 0).getTime() -
        new Date(left.updatedAt || left.requestedAt || left.createdAt || 0).getTime(),
    )

    return String(sortedMatches[0]?.id || '').trim()
  }

  const resolveAdmissionApprovalLeadId = (notification) => {
    const directId = String(notification?.moduleId || '').trim()
    if (directId) return directId
    const description = String(notification?.requestDescription || '').trim()
    return description.startsWith('ADMISSION_APPROVAL:')
      ? description.slice('ADMISSION_APPROVAL:'.length).trim()
      : ''
  }

  const approveBranchAdmissionNotification = async (notification) => {
    const notificationId = String(notification?.id || notification?.requestId || '').trim()
    const leadId = resolveAdmissionApprovalLeadId(notification)
    if (!leadId || processingBranchNotification.id === notificationId) return
    setProcessingBranchNotification({ id: notificationId, action: 'accept' })
    try {
      await request(`/sales-admins/admissions/approval-requests/${encodeURIComponent(leadId)}/approve`, { method: 'POST' })
      await loadBranchNotifications({ force: true })
    } catch (error) {
      console.error('Failed to approve admission request:', error)
    } finally {
      setProcessingBranchNotification({ id: '', action: '' })
    }
  }

  const rejectBranchAdmissionNotification = async (notification) => {
    const notificationId = String(notification?.id || notification?.requestId || '').trim()
    const leadId = resolveAdmissionApprovalLeadId(notification)
    if (!leadId || processingBranchNotification.id === notificationId) return
    const reason = window.prompt('Reason for rejecting this admission (optional):', '')
    if (reason === null) return
    setProcessingBranchNotification({ id: notificationId, action: 'reject' })
    try {
      await request(`/sales-admins/admissions/approval-requests/${encodeURIComponent(leadId)}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() }),
      })
      await loadBranchNotifications({ force: true })
    } catch (error) {
      console.error('Failed to reject admission request:', error)
    } finally {
      setProcessingBranchNotification({ id: '', action: '' })
    }
  }

  const acceptBranchRequest = (notification) => notification?.kind === 'sales-crm-admission-approval-request'
    ? approveBranchAdmissionNotification(notification)
    : acceptBranchCourseEditNotification(notification)
  const rejectBranchRequest = (notification) => notification?.kind === 'sales-crm-admission-approval-request'
    ? rejectBranchAdmissionNotification(notification)
    : rejectBranchCourseEditNotification(notification)

  const acceptBranchCourseEditNotification = async (notification) => {
    const notificationId = String(notification?.id || notification?.requestId || '').trim()
    if (processingBranchNotification.id === notificationId) return

    setProcessingBranchNotification({ id: notificationId, action: 'accept' })
    let requestId = ''

    try {
      requestId = await resolveCourseEditRequestId(notification)
      if (!requestId) {
        setCourseActionError('Unable to find the edit request to accept.')
        return
      }

      const acceptedRequest = await acceptCourseEditRequest(requestId, {
        responseNote: 'Accepted by branch admin',
      })

      if (acceptedRequest?.id) {
        setBranchNotificationRecords((current) =>
          current.map((item) =>
            String(item.requestId || item.id || '').trim() === requestId
              ? {
                ...item,
                requestStatus: 'accepted',
                tone: 'green',
                actionLabel: 'Accepted',
                categoryLabel: 'Accepted',
                unread: true,
              }
              : item,
          ),
        )
        // Refresh in the background so the click does not wait for another API call.
        void loadBranchNotifications()
      }

      void openBranchNotificationTarget({
        ...notification,
        requestStatus: 'accepted',
      })
    } catch (error) {
      console.error('Failed to accept course edit request:', error)
    } finally {
      setProcessingBranchNotification({ id: '', action: '' })
    }
  }

  const rejectBranchCourseEditNotification = async (notification) => {
    const notificationId = String(notification?.id || notification?.requestId || '').trim()
    if (processingBranchNotification.id === notificationId) return

    setProcessingBranchNotification({ id: notificationId, action: 'reject' })
    let requestId = ''

    try {
      requestId = await resolveCourseEditRequestId(notification)
      if (!requestId) {
        setCourseActionError('Unable to find the edit request to reject.')
        return
      }

      const rejectedRequest = await rejectCourseEditRequest(requestId, {
        responseNote: 'Rejected by branch admin',
      })

      if (rejectedRequest?.id) {
        setBranchNotificationRecords((current) =>
          current.map((item) =>
            String(item.requestId || item.id || '').trim() === requestId
              ? {
                  ...item,
                  requestStatus: 'rejected',
                  tone: 'red',
                  actionLabel: 'Rejected',
                  categoryLabel: 'Rejected',
                  unread: true,
                }
              : item,
          ),
        )
        void loadBranchNotifications()
      }

      void openBranchNotificationTarget({
        ...notification,
        requestStatus: 'rejected',
      })
    } catch (error) {
      console.error('Failed to reject course edit request:', error)
    } finally {
      setProcessingBranchNotification({ id: '', action: '' })
    }
  }

  const markAllBranchNotificationsAsRead = async () => {
    if (isMarkingBranchNotifications) return
    setIsNotificationMenuOpen(false)
    if (!branchPageUnreadNotificationCount) return

    setIsMarkingBranchNotifications(true)
    try {
      branchNotificationsMutationVersionRef.current += 1
      const response = await request('/notifications/mark-read', {
        method: 'PATCH',
        body: JSON.stringify({}),
      })
      setBranchNotificationMeta((current) => ({ ...current, unreadCount: Number(response?.data?.unreadCount ?? 0) }))
      setBranchNotificationRecords((current) => current.map((item) => ({ ...item, read: true, dropdownViewed: true })))
    } catch (error) {
      console.error('Failed to sync branch notification mark-all state:', error)
      void loadBranchNotifications({ force: true })
    } finally {
      setIsMarkingBranchNotifications(false)
    }
  }
  const latestBranchCourseCode = useMemo(() => {
    const latestCourse = [...branchCourseCards]
      .filter((course) => String(course?.courseCode || '').trim())
      .sort((left, right) => {
        const createdAtDifference = (Date.parse(right?.createdAt || '') || 0) - (Date.parse(left?.createdAt || '') || 0)
        return createdAtDifference || String(right?.courseCode || '').localeCompare(String(left?.courseCode || ''), undefined, { numeric: true })
      })[0]
    return String(latestCourse?.courseCode || '').trim()
  }, [branchCourseCards])

  const filteredBranchCourseCards = useMemo(() => {
    const q = appliedCourseSearchTerm.trim().toLowerCase()
    const filtered = branchCourseCards.filter((course) => {
      const matchesSearch = !q || [course.name, course.courseCode, course.courseType].some((value) => String(value || '').toLowerCase().includes(q))
      const matchesStatus = courseStatusFilter === 'all' || String(course.status || 'Active').toLowerCase() === courseStatusFilter
      const matchesType = courseTypeFilter === 'all' || String(course.courseType || '').trim().toLowerCase() === courseTypeFilter
      return matchesSearch && matchesStatus && matchesType
    })

    return [...filtered].sort((left, right) => {
      let comparison = 0
      if (courseSortBy === 'name') comparison = String(left.name || '').localeCompare(String(right.name || ''))
      else if (courseSortBy === 'courseCode') comparison = String(left.courseCode || '').localeCompare(String(right.courseCode || ''))
      else if (courseSortBy === 'fee') comparison = Number(getBranchCourseFinalFeeValue(left) || 0) - Number(getBranchCourseFinalFeeValue(right) || 0)
      else comparison = new Date(left.createdAt || 0).getTime() - new Date(right.createdAt || 0).getTime()
      return courseSortOrder === 'asc' ? comparison : -comparison
    })
  }, [appliedCourseSearchTerm, branchCourseCards, courseSortBy, courseSortOrder, courseStatusFilter, courseTypeFilter])

  useEffect(() => {
    setBranchCoursePage(1)
  }, [appliedCourseSearchTerm, courseStatusFilter, courseTypeFilter, courseSortBy, courseSortOrder])

  const courseTypeOptions = useMemo(() => {
    const uniqueTypes = new Map()
    branchCourseCards.forEach((course) => {
      const courseType = String(course?.courseType || '').trim()
      if (!courseType) return
      const key = courseType.toLowerCase()
      if (!uniqueTypes.has(key)) uniqueTypes.set(key, courseType)
    })
    return Array.from(uniqueTypes.values()).sort((left, right) => left.localeCompare(right))
  }, [branchCourseCards])

  const matchingCourseTypeOptions = useMemo(() => {
    const query = String(addCourseForm.courseType || '').trim().toLowerCase()
    return courseTypeOptions
      .filter((courseType) => !query || courseType.toLowerCase().includes(query))
  }, [addCourseForm.courseType, courseTypeOptions])

  const totalBranchCoursePages = Math.max(1, Math.ceil(filteredBranchCourseCards.length / BRANCH_COURSES_PER_PAGE))
  const safeBranchCoursePage = Math.min(branchCoursePage, totalBranchCoursePages)
  const visibleBranchCourses = useMemo(() => {
    const start = (safeBranchCoursePage - 1) * BRANCH_COURSES_PER_PAGE
    return filteredBranchCourseCards.slice(start, start + BRANCH_COURSES_PER_PAGE)
  }, [filteredBranchCourseCards, safeBranchCoursePage])
  const editingCourseRecord = useMemo(
    () => branchCourseCards.find((course) => String(course.id || '').trim() === String(editingCourseId || '').trim()) || null,
    [branchCourseCards, editingCourseId],
  )
  const courseCalculationSelections = normalizeBranchCoursePaymentPlanSelections(addCourseForm.paymentPlans)
  const courseSavedCalculationSelections = normalizeBranchCoursePaymentPlanSelections(addCourseSavedPaymentPlans)
  const courseCalculations = useCourseCalculations({
    finalFee: getBranchCourseFinalFeeValue(addCourseForm),
    installmentCounts: [...courseCalculationSelections, ...courseSavedCalculationSelections].map((plan) => getBranchCoursePaymentPlanInstallmentCount(plan) || 1),
    moduleSubmoduleCounts: normalizeBranchCourseModels(addCourseForm.models).map((model) => model.submodels.length),
  }, isAddCourseOpen)
  const savedHierarchyCalculations = useCourseCalculations({
    finalFee: 0, installmentCounts: [],
    moduleSubmoduleCounts: normalizeBranchCourseModels(savedCourseHierarchy.filter(Boolean)).map((model) => model.submodels.length),
  }, isAddCourseOpen)
  const addCourseHierarchy = useMemo(
    () => buildBranchCourseHierarchySummary(addCourseForm.models, courseCalculations.data?.modules),
    [addCourseForm.models, courseCalculations.data],
  )
  const activeCourseModelIndex = Math.min(selectedSavedModelIndex, Math.max(addCourseHierarchy.length - 1, 0))
  const activeCourseModel = addCourseHierarchy[activeCourseModelIndex] || null
  const activeCourseModelSubmodelCount = activeCourseModel?.submodels?.length || 0

  useEffect(() => {
    if (!addCourseHierarchy.length) {
      if (selectedSavedModelIndex !== 0) {
        setSelectedSavedModelIndex(0)
      }
      return
    }

    if (selectedSavedModelIndex >= addCourseHierarchy.length) {
      setSelectedSavedModelIndex(addCourseHierarchy.length - 1)
    }
  }, [addCourseHierarchy.length, selectedSavedModelIndex])

  useEffect(() => {
    if (!activeCourseModelSubmodelCount) {
      if (selectedSavedSubmodelIndex !== 0) {
        setSelectedSavedSubmodelIndex(0)
      }
      return undefined
    }

    if (selectedSavedSubmodelIndex > activeCourseModelSubmodelCount) {
      setSelectedSavedSubmodelIndex(activeCourseModelSubmodelCount)
    }
  }, [activeCourseModelSubmodelCount, selectedSavedSubmodelIndex])

  const addCourseFinalFee = useMemo(() => {
    const actualFees = Number(addCourseForm.actualFees || 0)
    const registrationFees = Number(addCourseForm.registrationFees || 0)
    const discount = Number(addCourseForm.discount || 0)

    if (Number.isNaN(actualFees) || Number.isNaN(registrationFees) || Number.isNaN(discount)) return ''
    return String(Math.max(actualFees + registrationFees - discount, 0))
  }, [addCourseForm.actualFees, addCourseForm.discount, addCourseForm.registrationFees])

  const addCourseValidationErrors = useMemo(() => createBranchCourseErrors(addCourseForm), [addCourseForm])
  const addCourseDuplicateErrors = useMemo(
    () => getBranchCourseDuplicateErrors(addCourseForm, branchCourseCards, editingCourseId),
    [addCourseForm.courseCode, addCourseForm.name, branchCourseCards, editingCourseId],
  )
  const addCourseVisibleBasicErrors = useMemo(
    () => ({
      ...addCourseValidationErrors.basic,
      ...addCourseDuplicateErrors,
    }),
    [addCourseDuplicateErrors, addCourseValidationErrors.basic],
  )
  const addCoursePaymentPlanSelections = useMemo(
    () => normalizeBranchCoursePaymentPlanSelections(addCourseForm.paymentPlans),
    [addCourseForm.paymentPlans],
  )
  const addCoursePaymentPlanLookup = useMemo(
    () => new Map(branchInstallmentTemplates.map((template) => [String(template.id || '').trim(), template])),
    [branchInstallmentTemplates],
  )
  const addCoursePaymentPlanOptions = useMemo(
    () => {
      const activeTemplates = branchInstallmentTemplates.filter((template) => String(template?.status || '').trim().toUpperCase() === 'ACTIVE')
      const planOrder = (template) => {
        const name = String(template?.templateName || '').trim().toLowerCase()
        const isFullPayment = String(template?.planType || '').trim().toUpperCase() === 'FULL_PAYMENT'
          || name.includes('full payment')
          || name.includes('full installment')
        if (isFullPayment) return 0
        const count = Number(template?.installmentCount) || Number(name.match(/(\d+)\s*(?:installment|instalment)/)?.[1]) || Number.MAX_SAFE_INTEGER
        return count
      }
      return [...activeTemplates].sort((left, right) => {
        const orderDifference = planOrder(left) - planOrder(right)
        if (orderDifference !== 0) return orderDifference
        return String(left?.templateName || '').localeCompare(String(right?.templateName || ''), undefined, { sensitivity: 'base' })
      })
    },
    [branchInstallmentTemplates],
  )
  const addCoursePaymentPlanSelectedIds = useMemo(
    () =>
      addCoursePaymentPlanSelections.map((plan) => (
        plan.type === 'custom'
          ? BRANCH_PAYMENT_PLAN_CUSTOM_VALUE
          : String(plan.templateId || plan.id || '').trim()
      )).filter(Boolean),
    [addCoursePaymentPlanSelections],
  )
  const addCoursePaymentPlanDisplayPlans = useMemo(
    () =>
      addCoursePaymentPlanSelections.map((plan, planIndex) => {
        const matchedTemplate = plan.type === 'template'
          ? addCoursePaymentPlanLookup.get(String(plan.templateId || '').trim())
          : null
        const rawInstallmentCount = String(plan.installmentCount || '').trim()
        const installmentCount = plan.type === 'custom' && !rawInstallmentCount
          ? 0
          : getBranchCoursePaymentPlanInstallmentCount(plan)
        const installments = courseCalculations.data?.paymentPlans?.[planIndex] || []

        return {
          ...plan,
          templateName: matchedTemplate?.templateName || plan.templateName,
          dueRule: matchedTemplate?.dueRule || plan.dueRule,
          status: matchedTemplate?.status || plan.status,
          installmentCount: plan.type === 'custom' && !rawInstallmentCount ? '' : installmentCount,
          installments: installmentCount > 0 ? installments : [],
          installmentCountLabel: rawInstallmentCount,
        }
      }),
    [courseCalculations.data, addCoursePaymentPlanLookup, addCoursePaymentPlanSelections],
  )
  const addCourseSavedPaymentPlanDisplayPlans = useMemo(
    () =>
      addCourseSavedPaymentPlans.map((plan, planIndex) => {
        const matchedTemplate = plan.type === 'template'
          ? addCoursePaymentPlanLookup.get(String(plan.templateId || '').trim())
          : null
        const rawInstallmentCount = String(plan.installmentCount || '').trim()
        const installmentCount = plan.type === 'custom' && !rawInstallmentCount
          ? 0
          : getBranchCoursePaymentPlanInstallmentCount(plan)
        const installments = courseCalculations.data?.paymentPlans?.[courseCalculationSelections.length + planIndex] || []

        return {
          ...plan,
          templateName: matchedTemplate?.templateName || plan.templateName,
          dueRule: matchedTemplate?.dueRule || plan.dueRule,
          status: matchedTemplate?.status || plan.status,
          installmentCount: plan.type === 'custom' && !rawInstallmentCount ? '' : installmentCount,
          installments: installmentCount > 0 ? installments : [],
          installmentCountLabel: rawInstallmentCount,
        }
      }),
    [courseCalculations.data, courseCalculationSelections.length, addCoursePaymentPlanLookup, addCourseSavedPaymentPlans],
  )
  const addCourseDraftCustomPaymentPlan = useMemo(
    () => normalizeBranchCoursePaymentPlanSelections(addCourseForm.paymentPlans).find((plan) => plan.type === 'custom') || null,
    [addCourseForm.paymentPlans],
  )
  const addCoursePaymentPlanValidationError = useMemo(() => {
    if (!addCoursePaymentPlanDisplayPlans.length) {
      return 'Please select at least one payment plan.'
    }

    return ''
  }, [addCoursePaymentPlanDisplayPlans])
  const addCoursePaymentPlanVisibleError = addCoursePaymentPlanSaveAttempted ? addCoursePaymentPlanValidationError : ''
  const savedCourseRows = useMemo(
    () => buildBranchCourseHierarchySummary(savedCourseHierarchy.filter(Boolean), savedHierarchyCalculations.data?.modules),
    [savedCourseHierarchy, savedHierarchyCalculations.data],
  )

  const bulkSubmodulePreview = useMemo(() => {
    const parsed = parseBulkBranchSubmoduleNames(bulkSubmoduleInput)
    const existingKeys = new Set(
      (activeCourseModel?.submodels || [])
        .map((submodule) => normalizeBranchSubmoduleKey(submodule?.name))
        .filter(Boolean),
    )
    const existingNames = parsed.names.filter((name) => existingKeys.has(normalizeBranchSubmoduleKey(name)))
    const newNames = parsed.names.filter((name) => !existingKeys.has(normalizeBranchSubmoduleKey(name)))

    return {
      ...parsed,
      existingNames,
      newNames,
    }
  }, [activeCourseModel, bulkSubmoduleInput])

  const shouldShowBasicAddCourseError = (field) =>
    Boolean(addCourseTouched[field] && addCourseVisibleBasicErrors[field])

  const shouldShowModelNameError = (modelIndex) =>
    Boolean(
      addCourseTouched[`model-${modelIndex}-name`] &&
      addCourseValidationErrors.hierarchy.models?.[modelIndex]?.name,
    )

  const shouldShowSubmodelError = (modelIndex, submodelIndex) =>
    Boolean(
      addCourseTouched[`model-${modelIndex}-submodel-${submodelIndex}-name`] &&
      addCourseValidationErrors.hierarchy.models?.[modelIndex]?.submodels?.[submodelIndex]?.name,
    )

  const shouldShowModelSubmodelsError = (modelIndex) =>
    Boolean(
      addCourseTouched[`model-${modelIndex}-submodels`] &&
      addCourseValidationErrors.hierarchy.models?.[modelIndex]?.submodelsError,
    )

  const markAddCourseTouched = (key) => {
    setAddCourseTouched((current) => ({
      ...current,
      [key]: true,
    }))
  }

  const updateAddCourseField = (field, value) => {
    setAddCourseError('')
    if (field === 'courseCode' || field === 'courseType' || field === 'name') {
      setAddCourseTouched((current) => ({ ...current, [field]: true }))
    }
    setAddCourseForm((current) => ({
      ...current,
      [field]: field === 'courseCode' ? normalizeBranchCourseCode(value) : value,
    }))
  }

  const updateAddCourseNumericField = (field, value) => {
    const numericValue = String(value || '').replace(/[^\d]/g, '')
    const normalizedValue =
      numericValue.length > 1 ? numericValue.replace(/^0+(?=\d)/, '') : numericValue
    updateAddCourseField(field, normalizedValue)
  }

  const updateAddCoursePaymentPlanSelections = (selectedValues = []) => {
    setAddCourseError('')
    setAddCourseForm((current) => {
      const normalizedSelectedIds = Array.isArray(selectedValues)
        ? selectedValues.map((value) => String(value || '').trim()).filter(Boolean)
        : []
      const currentPlans = normalizeBranchCoursePaymentPlanSelections(current.paymentPlans)
      const currentTemplatePlans = new Map(
        currentPlans
          .filter((plan) => plan.type === 'template')
          .map((plan) => [String(plan.templateId || plan.id || '').trim(), plan]),
      )
      const currentCustomPlan = currentPlans.find((plan) => plan.type === 'custom') || null
      const nextPlans = []

      normalizedSelectedIds.forEach((selectedId) => {
        if (selectedId === BRANCH_PAYMENT_PLAN_CUSTOM_VALUE) {
          nextPlans.push(
            currentCustomPlan || normalizeBranchCoursePaymentPlanSelection({
              id: BRANCH_PAYMENT_PLAN_CUSTOM_VALUE,
              type: 'custom',
              templateId: BRANCH_PAYMENT_PLAN_CUSTOM_VALUE,
              templateName: 'Custom',
              installmentCount: '',
              installments: [],
              dueRule: 'Custom',
              allowCustomization: true,
              status: 'Active',
            }),
          )
          return
        }

        const template = addCoursePaymentPlanLookup.get(selectedId)
        if (!template) return

        const templateId = String(template.id || '').trim()
        const existingPlan = currentTemplatePlans.get(templateId)
        const defaultCount = Math.max(1, Number(template.installmentCount) || 1)

        nextPlans.push(
          existingPlan || normalizeBranchCoursePaymentPlanSelection({
            id: templateId,
            type: 'template',
            templateId,
            templateName: template.templateName,
            installmentCount: String(defaultCount),
            installments: createBranchInstallmentAmounts(defaultCount, ''),
            dueRule: template.dueRule,
            allowCustomization: template.allowCustomization,
            status: template.status,
          }),
        )
      })

      return {
        ...current,
        paymentPlans: nextPlans,
      }
    })
  }

  const updateAddCourseCustomPaymentPlanInstallmentCount = (value) => {
    setAddCourseError('')
    setAddCourseForm((current) => {
      const safeCountValue = String(value || '').replace(/[^\d]/g, '')
      const currentPlans = normalizeBranchCoursePaymentPlanSelections(current.paymentPlans)
      let customPlanFound = false

      const nextPlans = currentPlans.map((plan) => {
        if (plan.type !== 'custom') return plan
        customPlanFound = true
        return {
          ...plan,
          installmentCount: safeCountValue ? String(Math.max(1, Number(safeCountValue) || 1)) : '',
        }
      })

      if (!customPlanFound) {
        nextPlans.push(
          normalizeBranchCoursePaymentPlanSelection({
            id: BRANCH_PAYMENT_PLAN_CUSTOM_VALUE,
            type: 'custom',
            templateId: BRANCH_PAYMENT_PLAN_CUSTOM_VALUE,
            templateName: 'Custom',
            installmentCount: safeCountValue ? String(Math.max(1, Number(safeCountValue) || 1)) : '',
            installments: [],
            dueRule: 'Custom',
            allowCustomization: true,
            status: 'Active',
          }),
        )
      }

      return {
        ...current,
        paymentPlans: nextPlans,
      }
    })
  }

  const saveAddCoursePaymentPlans = () => {
    const nextSavedPlans = normalizeBranchCoursePaymentPlanSelections(addCourseForm.paymentPlans)
    setAddCourseSavedPaymentPlans(nextSavedPlans)
    setAddCourseSavedPaymentPlanId('')
    setIsPaymentPlanDropdownOpen(false)
    setAddCoursePaymentPlanSaveAttempted(false)
    setAddCourseTouched((current) => ({
      ...current,
      paymentPlans: true,
    }))
  }

  const clearAddCoursePaymentPlans = () => {
    setAddCourseError('')
    setAddCourseTouched((current) => ({
      ...current,
      paymentPlans: true,
    }))
    setAddCourseForm((current) => ({
      ...current,
      paymentPlans: [],
    }))
    setAddCourseSavedPaymentPlans([])
    setAddCourseSavedPaymentPlanId('')
    setAddCoursePaymentPlanSaveAttempted(false)
  }

  const updateAddCourseModelField = (modelIndex, field, value) => {
    setAddCourseError('')
    setAddCourseForm((current) => {
      const models = normalizeBranchCourseModels(current.models)
      return {
        ...current,
        models: models.map((model, index) =>
          index === modelIndex
            ? {
              ...model,
              [field]: value,
            }
            : model,
        ),
      }
    })
  }

  const updateAddCourseSubmodelField = (modelIndex, submodelIndex, value) => {
    setAddCourseError('')
    setAddCourseForm((current) => {
      const models = normalizeBranchCourseModels(current.models)
      return {
        ...current,
        models: models.map((model, index) =>
          index === modelIndex
            ? {
              ...model,
              submodels: normalizeBranchCourseSubmodels(model.submodels, modelIndex).map((submodel, itemIndex) =>
                itemIndex === submodelIndex
                  ? {
                    ...submodel,
                    name: value,
                  }
                  : submodel,
              ),
            }
            : model,
        ),
      }
    })
  }

  const ensureAddCourseModelDraft = () => {
    setAddCourseForm((current) => {
      const models = normalizeBranchCourseModels(current.models)
      if (models.length) return current

      return {
        ...current,
        models: [createBranchCourseModel(1, '', [])],
      }
    })
    setSelectedSavedModelIndex(0)
  }

  const snapshotCourseModelForSave = (modelIndex) => {
    const model = addCourseHierarchy[modelIndex]
    if (!model) return null

    return {
      ...model,
      submodels: (model.submodels || []).map((submodel) => ({
        ...submodel,
      })),
    }
  }

  const addAddCourseModel = () => {
    setAddCourseError('')
    const savedModels = normalizeBranchCourseModels(savedCourseHierarchy)
    const nextModelIndex = savedModels.length
    setAddCourseForm((current) => ({
      ...current,
      models: [
        ...savedModels,
        createBranchCourseModel(nextModelIndex + 1, '', []),
      ],
    }))
    setSelectedSavedModelIndex(nextModelIndex)
    setSelectedSavedSubmodelIndex(0)
    setIsCourseSubmoduleListExpanded(false)
    setCourseEditorStage('module')
    setIsSubmoduleDraftOpen(false)
    setIsBulkSubmoduleDraftOpen(false)
    setBulkSubmoduleInput('')
    setBulkSubmoduleFeedback(null)
    setSubmoduleDraftRestoreLength(null)
    setAddCourseTouched({})
  }

  const markCurrentCourseModelTouched = (modelIndex) => {
    const safeModel = addCourseHierarchy[Math.max(0, Math.min(modelIndex, addCourseHierarchy.length - 1))] || null
    if (!safeModel) return

    const nextTouched = { ...addCourseTouched }
    nextTouched[`model-${modelIndex}-name`] = true
    nextTouched[`model-${modelIndex}-submodels`] = true
      ; (safeModel.submodels || []).forEach((_, submodelIndex) => {
        nextTouched[`model-${modelIndex}-submodel-${submodelIndex}-name`] = true
      })
    setAddCourseTouched(nextTouched)
  }

  const markCurrentCourseSubmodelTouched = (modelIndex, submodelIndex) => {
    setAddCourseTouched((current) => ({
      ...current,
      [`model-${modelIndex}-submodel-${submodelIndex}-name`]: true,
      [`model-${modelIndex}-submodels`]: true,
    }))
  }

  const getCurrentCourseModelError = (modelIndex) => {
    const modelErrors = addCourseValidationErrors.hierarchy.models?.[modelIndex] || {}
    const submodelError = (modelErrors.submodels || []).find((submodelErrors) => submodelErrors?.name)?.name
    return modelErrors.name || modelErrors.submodelsError || submodelError || ''
  }

  const getCurrentCourseModuleNameError = (modelIndex) =>
    addCourseValidationErrors.hierarchy.models?.[modelIndex]?.name || ''

  const getCurrentCourseSubmodelError = (modelIndex, submodelIndex) =>
    addCourseValidationErrors.hierarchy.models?.[modelIndex]?.submodels?.[submodelIndex]?.name || ''

  const handleCourseModelSave = (modelIndex) => {
    markCurrentCourseModelTouched(modelIndex)

    const error = getCurrentCourseModelError(modelIndex)
    if (error) {
      setAddCourseError(error)
      return false
    }

    const snapshot = snapshotCourseModelForSave(modelIndex)
    if (snapshot) {
      setSavedCourseHierarchy((current) => {
        const next = [...current]
        next[modelIndex] = snapshot
        return next
      })
    }

    setAddCourseError('')
    return true
  }

  const handleCourseModelSaveAndNext = (modelIndex) => {
    // The submodule step is still being edited, so validate only the module name here.
    // Submodule validation should begin when the user saves or submits the module.
    setAddCourseTouched((current) => ({
      ...current,
      [`model-${modelIndex}-name`]: true,
    }))

    const moduleError = getCurrentCourseModuleNameError(modelIndex)
    if (moduleError) {
      setAddCourseError(moduleError)
      return
    }

    const existingSubmodelCount = Array.isArray(addCourseHierarchy[modelIndex]?.submodels)
      ? addCourseHierarchy[modelIndex].submodels.length
      : 0

    setSelectedSavedSubmodelIndex(existingSubmodelCount)
    setIsCourseSubmoduleListExpanded(false)
    setCourseEditorStage('submodule')
    setIsSubmoduleDraftOpen(false)
    setIsBulkSubmoduleDraftOpen(false)
    setBulkSubmoduleInput('')
    setBulkSubmoduleFeedback(null)
  }

  const handleCourseEditorCancel = () => {
    const savedModuleCount = Array.isArray(savedCourseHierarchy) ? savedCourseHierarchy.length : 0
    setAddCourseError('')
    setAddCourseForm((current) => ({
      ...current,
      models: normalizeBranchCourseModels(savedCourseHierarchy),
    }))
    setCourseEditorStage('closed')
    setIsSubmoduleDraftOpen(false)
    setIsBulkSubmoduleDraftOpen(false)
    setBulkSubmoduleInput('')
    setBulkSubmoduleFeedback(null)
    setSelectedSavedModelIndex(Math.max(0, savedModuleCount - 1))
    setSelectedSavedSubmodelIndex(0)
    setIsCourseSubmoduleListExpanded(false)
    setSubmoduleDraftRestoreLength(null)
    setAddCourseTouched({})
  }

  const openBulkSubmoduleDraft = () => {
    setAddCourseError('')
    setBulkSubmoduleInput('')
    setBulkSubmoduleFeedback(null)
    setIsSubmoduleDraftOpen(false)
    setIsBulkSubmoduleDraftOpen(true)
  }

  const openBulkSubmoduleDraftForModel = (modelIndex) => {
    const model = addCourseForm.models?.[modelIndex]
    if (!model) return

    setSelectedSavedModelIndex(modelIndex)
    setSelectedSavedSubmodelIndex(normalizeBranchCourseSubmodels(model.submodels, modelIndex).length)
    setCourseEditorStage('submodule')
    openBulkSubmoduleDraft()
  }

  const cancelBulkSubmoduleDraft = () => {
    setBulkSubmoduleInput('')
    setBulkSubmoduleFeedback(null)
    setIsBulkSubmoduleDraftOpen(false)
    setAddCourseError('')
  }

  const addBulkSubmodulesToCurrentModule = () => {
    const { names, newNames, duplicateCount, existingNames } = bulkSubmodulePreview

    if (!names.length) {
      setBulkSubmoduleFeedback({ type: 'error', message: 'Please enter at least one submodule.' })
      return
    }

    if (!newNames.length) {
      setBulkSubmoduleFeedback({ type: 'error', message: 'All entered submodules already exist in this module.' })
      return
    }

    const modelIndex = activeCourseModelIndex
    setAddCourseForm((current) => {
      const models = normalizeBranchCourseModels(current.models)
      return {
        ...current,
        models: models.map((model, index) => {
          if (index !== modelIndex) return model

          const currentSubmodules = normalizeBranchCourseSubmodels(model.submodels, modelIndex)
          return {
            ...model,
            submodels: [
              ...currentSubmodules,
              ...newNames.map((name, indexOffset) => createBranchCourseSubmodel(currentSubmodules.length + indexOffset + 1, name)),
            ],
          }
        }),
      }
    })
    setSelectedSavedSubmodelIndex((current) => current + newNames.length)
    setBulkSubmoduleInput('')
    setIsBulkSubmoduleDraftOpen(false)
    setBulkSubmoduleFeedback({
      type: 'success',
      message: `${newNames.length} submodule${newNames.length === 1 ? '' : 's'} added to the module draft.${duplicateCount || existingNames.length ? ` ${duplicateCount + existingNames.length} duplicate entr${duplicateCount + existingNames.length === 1 ? 'y was' : 'ies were'} skipped.` : ''}`,
    })
    setAddCourseError('')
  }

  const openCourseSubmodelDraft = (modelIndex, draftIndexOverride = null) => {
    const model = addCourseHierarchy[modelIndex]
    if (!model) return

    const submodels = Array.isArray(model.submodels) ? model.submodels : []
    const draftIndex = Math.max(Number.isInteger(draftIndexOverride) ? draftIndexOverride : selectedSavedSubmodelIndex, 0)
    const shouldAppendDraft = draftIndex >= submodels.length
    setSubmoduleDraftRestoreIndex(selectedSavedSubmodelIndex)
    setSubmoduleDraftRestoreLength(shouldAppendDraft ? submodels.length : null)
    setAddCourseError('')
    setAddCourseForm((current) => {
      const models = normalizeBranchCourseModels(current.models)
      const nextModels = models.map((item, index) => {
        if (index !== modelIndex) return item

        const nextSubmodels = normalizeBranchCourseSubmodels(item.submodels, modelIndex)
        const needsAppend = draftIndex >= nextSubmodels.length

        return {
          ...item,
          submodels: needsAppend
            ? [...nextSubmodels, createBranchCourseSubmodel(nextSubmodels.length + 1, '')]
            : nextSubmodels,
        }
      })

      return {
        ...current,
        models: nextModels,
      }
    })
    setCourseEditorStage('submodule')
    setIsSubmoduleDraftOpen(true)
    setIsCourseSubmoduleListExpanded(draftIndex >= 5)
    setSelectedSavedSubmodelIndex(draftIndex)
  }

  const handleCourseSubmodelSave = (modelIndex) => {
    const model = addCourseHierarchy[modelIndex]
    if (!model) return false

    const submodels = Array.isArray(model.submodels) ? model.submodels : []
    const currentSubmodelIndex = Math.min(selectedSavedSubmodelIndex, Math.max(submodels.length - 1, 0))
    markCurrentCourseSubmodelTouched(modelIndex, currentSubmodelIndex)

    const currentError = getCurrentCourseSubmodelError(modelIndex, currentSubmodelIndex)
    if (currentError) {
      setAddCourseError(currentError)
      return false
    }

    setAddCourseError('')
    setSelectedSavedSubmodelIndex((current) => current + 1)
    setIsSubmoduleDraftOpen(false)
    setSubmoduleDraftRestoreIndex((current) => current)
    setSubmoduleDraftRestoreLength(null)
    return true
  }

  const handleCourseSubmodelCancel = (modelIndex) => {
    setAddCourseError('')
    setAddCourseForm((current) => {
      if (!Number.isInteger(submoduleDraftRestoreLength)) return current

      const models = normalizeBranchCourseModels(current.models)
      return {
        ...current,
        models: models.map((model, index) => {
          if (index !== modelIndex) return model

          const nextSubmodels = normalizeBranchCourseSubmodels(model.submodels, modelIndex)
          if (nextSubmodels.length <= submoduleDraftRestoreLength) return model

          return {
            ...model,
            submodels: nextSubmodels.slice(0, submoduleDraftRestoreLength),
          }
        }),
      }
    })
    setAddCourseTouched((current) => {
      const nextTouched = { ...current }
      delete nextTouched[`model-${modelIndex}-submodel-${selectedSavedSubmodelIndex}-name`]
      return nextTouched
    })
    setIsSubmoduleDraftOpen(false)
    setSelectedSavedSubmodelIndex(submoduleDraftRestoreIndex)
    setSubmoduleDraftRestoreLength(null)
  }

  const handleCourseSubmodelEdit = (modelIndex, submodelIndex) => {
    openCourseSubmodelDraft(modelIndex, submodelIndex)
  }

  const startInlineSubmoduleEdit = (modelIndex, submoduleIndex) => {
    const submodule = savedCourseRows[modelIndex]?.submodels?.[submoduleIndex]
    if (!submodule) return

    setInlineSubmoduleEdit({
      modelIndex,
      submoduleIndex,
      value: submodule.name || '',
    })
  }

  const startInlineSubmoduleAdd = (modelIndex) => {
    const submoduleCount = savedCourseRows[modelIndex]?.submodels?.length || 0
    setInlineSubmoduleEdit({
      modelIndex,
      submoduleIndex: submoduleCount,
      value: '',
      isNew: true,
    })
  }

  const cancelInlineSubmoduleEdit = () => {
    setInlineSubmoduleEdit(null)
  }

  const saveInlineSubmoduleEdit = () => {
    if (!inlineSubmoduleEdit || !inlineSubmoduleEdit.value.trim()) return

    const { modelIndex, submoduleIndex, value } = inlineSubmoduleEdit
    const nextName = value.trim()

    const updateModels = (models) => models.map((model, index) => {
      if (index !== modelIndex) return model

      const submodels = normalizeBranchCourseSubmodels(model.submodels, modelIndex)
      return {
        ...model,
        submodels: inlineSubmoduleEdit.isNew
          ? [...submodels, createBranchCourseSubmodel(submodels.length + 1, nextName)]
          : submodels.map((submodule, index) => (
            index === submoduleIndex ? { ...submodule, name: nextName } : submodule
          )),
      }
    })

    setAddCourseForm((current) => ({
      ...current,
      models: updateModels(normalizeBranchCourseModels(current.models)),
    }))
    setSavedCourseHierarchy((current) => updateModels(current))
    setInlineSubmoduleEdit(null)
  }

  const handleCourseSubmodelDelete = (modelIndex, submodelIndex) => {
    const model = savedCourseRows[modelIndex]
    const submodel = normalizeBranchCourseSubmodels(model?.submodels, modelIndex)[submodelIndex]

    setCourseSubmoduleDeleteTarget({
      modelIndex,
      submodelIndex,
      label: submodel?.name || `Submodule ${submodelIndex + 1}`,
    })
  }

  const closeCourseSubmoduleDeleteConfirm = () => {
    setCourseSubmoduleDeleteTarget(null)
  }

  const handleCourseSubmoduleDeleteConfirm = () => {
    if (!courseSubmoduleDeleteTarget) return

    const { modelIndex, submodelIndex } = courseSubmoduleDeleteTarget
    removeAddCourseSubmodel(modelIndex, submodelIndex)
    setAddCourseError('')
    setIsSubmoduleDraftOpen(false)
    setSelectedSavedSubmodelIndex((current) => {
      if (submodelIndex < current) return current - 1
      if (submodelIndex === current) return Math.max(0, current - 1)
      return current
    })
    setCourseSubmoduleDeleteTarget(null)
  }

  const handleCourseModuleFinalSave = (modelIndex) => {
    markCurrentCourseModelTouched(modelIndex)

    if (isSubmoduleDraftOpen) {
      const savedCurrentSubmodel = handleCourseSubmodelSave(modelIndex)
      if (!savedCurrentSubmodel) return false
    }

    const moduleError = getCurrentCourseModelError(modelIndex)
    if (moduleError) {
      setAddCourseError(moduleError)
      return false
    }

    const snapshot = snapshotCourseModelForSave(modelIndex)
    if (snapshot) {
      setSavedCourseHierarchy((current) => {
        const next = [...current]
        next[modelIndex] = snapshot
        return next
      })
    }

    setAddCourseError('')
    setCourseEditorStage('closed')
    setIsSubmoduleDraftOpen(false)
    setIsBulkSubmoduleDraftOpen(false)
    setBulkSubmoduleInput('')
    setSelectedSavedSubmodelIndex(0)
    setIsCourseSubmoduleListExpanded(false)
    setBulkSubmoduleFeedback(null)
    setSubmoduleDraftRestoreLength(null)
    return true
  }

  const removeAddCourseSubmodel = (modelIndex, submodelIndex) => {
    setAddCourseError('')
    setAddCourseForm((current) => {
      const models = normalizeBranchCourseModels(current.models)
      return {
        ...current,
        models: models.map((model, index) => {
          if (index !== modelIndex) return model

          const nextSubmodels = normalizeBranchCourseSubmodels(model.submodels, modelIndex).filter((_, itemIndex) => itemIndex !== submodelIndex)
          return {
            ...model,
            submodels: nextSubmodels,
          }
        }),
      }
    })
    setSavedCourseHierarchy((current) => current.map((model, index) => {
      if (index !== modelIndex) return model

      return {
        ...model,
        submodels: normalizeBranchCourseSubmodels(model.submodels, modelIndex)
          .filter((_, itemIndex) => itemIndex !== submodelIndex),
      }
    }))
  }

  const selectCourseModel = (modelIndex) => {
    const safeIndex = Math.max(0, Number(modelIndex) || 0)
    setSelectedSavedModelIndex(safeIndex)
    setSelectedSavedSubmodelIndex(0)
    setIsCourseSubmoduleListExpanded(false)
    setAddCourseStep(2)
    setCourseEditorStage('module')
    setIsSubmoduleDraftOpen(false)
    setIsBulkSubmoduleDraftOpen(false)
    setBulkSubmoduleInput('')
    setBulkSubmoduleFeedback(null)
    setSubmoduleDraftRestoreLength(null)
    setAddCourseError('')
  }

  const removeSavedCourseModel = (modelIndex) => {
    setAddCourseForm((current) => {
      const nextModels = Array.isArray(current.models) ? current.models.filter((_, index) => index !== modelIndex) : []
      return {
        ...current,
        models: nextModels,
      }
    })

    setSavedCourseHierarchy((current) => current.filter((_, index) => index !== modelIndex))

    setSelectedSavedModelIndex((current) => {
      if (current === modelIndex) return Math.max(0, modelIndex - 1)
      if (current > modelIndex) return current - 1
      return current
    })

  }

  const openCourseModuleDeleteConfirm = (modelIndex) => {
    const model = savedCourseRows[modelIndex]
    if (!model) return

    setCourseModuleDeleteTarget({
      modelIndex,
      label: model.name || `Module ${modelIndex + 1}`,
    })
  }

  const closeCourseModuleDeleteConfirm = () => {
    setCourseModuleDeleteTarget(null)
  }

  const handleCourseModuleDeleteConfirm = () => {
    if (!courseModuleDeleteTarget) return

    removeSavedCourseModel(courseModuleDeleteTarget.modelIndex)
    setCourseModuleDeleteTarget(null)
  }

  const resetAddCourseForm = (record = editingCourseRecord, draftKey = courseDraftKey) => {
    isAddCourseSubmitLockedRef.current = false
    const nextForm = record
      ? buildBranchCourseFormFromRecord(record)
      : {
          ...createInitialBranchCourseForm(),
          courseCode: getNextBranchCourseCode(branchProfile?.branchId || branchData?.branchId, branchCourseCards),
        }
    const nextHierarchy = record
      ? buildBranchCourseHierarchySummary(record.models || record.courseModels || record.modules || [])
      : []

    setAddCourseForm(nextForm)
    setAddCourseSavedPaymentPlans(normalizeBranchCoursePaymentPlanSelections(nextForm.paymentPlans))
    setAddCourseSavedPaymentPlanId('')
    setAddCoursePaymentPlanSaveAttempted(false)
    setAddCourseTouched({})
    setIsCourseTypeFocused(false)
    setAddCourseError('')
    setIsBulkSubmoduleDraftOpen(false)
    setBulkSubmoduleInput('')
    setBulkSubmoduleFeedback(null)
    setAddCourseStep(1)
    setCourseEditorStage('module')
    setSelectedSavedModelIndex(0)
    setSelectedSavedSubmodelIndex(0)
    setIsCourseSubmoduleListExpanded(false)
    setSavedCourseHierarchy(nextHierarchy)
    setSubmoduleDraftRestoreLength(null)
    writeBranchCourseDraft(draftKey, null)
  }

  const openAddCourseModal = async () => {
    const availableTemplates = branchInstallmentTemplates.length
      ? branchInstallmentTemplates
      : await loadBranchInstallmentPlanOptions()

    if (!availableTemplates.length) {
      setIsPaymentPlanRequiredOpen(true)
      return
    }

    isAddCourseSubmitLockedRef.current = false
    const nextDraftKey = 'new'
    setCourseDraftKey(nextDraftKey)
    resetAddCourseForm(null, nextDraftKey)
    setEditingCourseId('')
    setCourseSaveSuccess(null)
    setIsCourseEditConfirmOpen(false)
    setCourseModuleDeleteTarget(null)
    setCourseSubmoduleDeleteTarget(null)
    setIsAddCourseOpen(true)
    goToBranchSection('courses')
  }

  const closePaymentPlanRequiredModal = () => {
    setIsPaymentPlanRequiredOpen(false)
  }

  const goToCreatePaymentPlan = () => {
    setIsPaymentPlanRequiredOpen(false)
    navigate('/branch-dashboard?section=installments')
  }

  const openViewCourseDrawer = async (course) => {
    const requestId = viewCourseRequestRef.current + 1
    viewCourseRequestRef.current = requestId
    const courseId = resolveBranchCourseEditableId(course, branchCourseCards)
    const listCourse = normalizeBranchCourseRecord(course)

    setViewCourse(listCourse)
    setViewCourseTab('basic')
    setExpandedViewCourseModuleIds([])
    setViewCoursePaymentPlanOpenId('')
    setOpenCourseActionMenuId('')
    setCourseActionMenuPosition({ top: 0, left: 0 })

    if (!courseId) return

    try {
      const fullCourse = await getBranchCourse(courseId)
      if (fullCourse && viewCourseRequestRef.current === requestId) {
        setViewCourse(normalizeBranchCourseRecord(fullCourse))
      }
    } catch (error) {
      // Keep the list data visible if the detail request fails.
      console.warn('Failed to load full course details for view', error)
    }
  }

  const closeViewCourseDrawer = () => {
    viewCourseRequestRef.current += 1
    setViewCourse(null)
    setViewCourseTab('basic')
    setExpandedViewCourseModuleIds([])
    setViewCoursePaymentPlanOpenId('')
  }
  const openEditCourseModal = async (course) => {
    setIsCourseEditLoading(true)
    try { course = await getBranchCourse(resolveBranchCourseEditableId(course, branchCourseCards)) || course }
    catch (error) { setCourseSaveSuccess({ title: "Unable to load course", message: apiErrorMessage(error, "Please try again.") }); return }
    finally { setIsCourseEditLoading(false) }
    isAddCourseSubmitLockedRef.current = false
    const nextEditingCourseId = resolveBranchCourseEditableId(course, branchCourseCards)
    const draft = readBranchCourseDraft(nextEditingCourseId)
    const savedDraft = draft?.baseUpdatedAt === course.updatedAt ? draft : null
    const nextForm = savedDraft?.form || buildBranchCourseFormFromRecord(course)
    const nextSavedPaymentPlans = normalizeBranchCoursePaymentPlanSelections(nextForm.paymentPlans)
    setCourseDraftKey(nextEditingCourseId || 'new')
    setEditingCourseId(nextEditingCourseId)
    setAddCourseForm(nextForm)
    setAddCourseSavedPaymentPlans(nextSavedPaymentPlans)
    setAddCourseSavedPaymentPlanId('')
    setAddCoursePaymentPlanSaveAttempted(false)
    setAddCourseTouched(savedDraft?.touched || {})
    setAddCourseError('')
    setAddCourseStep(1)
    setCourseEditorStage('module')
    setIsSubmoduleDraftOpen(false)
    setSelectedSavedModelIndex(savedDraft?.selectedSavedModelIndex ?? 0)
    setSelectedSavedSubmodelIndex(savedDraft?.selectedSavedSubmodelIndex ?? 0)
    setSubmoduleDraftRestoreLength(Number.isInteger(savedDraft?.submoduleDraftRestoreLength) ? savedDraft.submoduleDraftRestoreLength : null)
    setSavedCourseHierarchy(
      Array.isArray(savedDraft?.savedCourseHierarchy) && savedDraft.savedCourseHierarchy.length
        ? savedDraft.savedCourseHierarchy
        : buildBranchCourseHierarchySummary(course?.models || course?.courseModels || course?.modules || []),
    )
    setOpenCourseActionMenuId('')
    setCourseActionMenuPosition({ top: 0, left: 0 })
    setCourseModuleDeleteTarget(null)
    setCourseSubmoduleDeleteTarget(null)
    setIsCourseEditConfirmOpen(false)
    setIsAddCourseOpen(true)
    goToBranchSection('courses')
  }

  const closeAddCourseModal = () => {
    isAddCourseSubmitLockedRef.current = false
    setIsAddCourseOpen(false)
    setIsCourseEditConfirmOpen(false)
    setCourseModuleDeleteTarget(null)
    setCourseSubmoduleDeleteTarget(null)
    setAddCourseStep(1)
    setIsCourseTypeFocused(false)
    setAddCourseSavedPaymentPlans([])
    setAddCourseSavedPaymentPlanId('')
    setAddCoursePaymentPlanSaveAttempted(false)
    setCourseEditorStage('module')
    setSelectedSavedSubmodelIndex(0)
    setIsCourseSubmoduleListExpanded(false)
    setSubmoduleDraftRestoreLength(null)
    setOpenCourseActionMenuId('')
    setCourseActionMenuPosition({ top: 0, left: 0 })
  }

  const closeCourseSaveSuccess = () => {
    setCourseSaveSuccess(null)
  }

  useEffect(() => {
    if (!isAddCourseOpen || !courseDraftKey) return undefined

    writeBranchCourseDraft(courseDraftKey, {
      baseUpdatedAt: addCourseForm.expectedUpdatedAt || null,
      form: addCourseForm,
      touched: addCourseTouched,
      step: addCourseStep,
      courseEditorStage,
      isSubmoduleDraftOpen,
      selectedSavedModelIndex,
      selectedSavedSubmodelIndex,
      submoduleDraftRestoreLength,
      savedCourseHierarchy,
    })

    return undefined
  }, [
    addCourseForm,
    addCourseStep,
    addCourseTouched,
    courseDraftKey,
    isAddCourseOpen,
    courseEditorStage,
    isSubmoduleDraftOpen,
    savedCourseHierarchy,
    selectedSavedModelIndex,
    selectedSavedSubmodelIndex,
  ])

  useEffect(() => {
    if (!isAddCourseOpen || courseEditorStage !== 'submodule' || !isSubmoduleDraftOpen) return undefined

    const frameId = window.requestAnimationFrame(() => {
      activeSubmoduleInputRef.current?.focus()
      activeSubmoduleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })

    return () => window.cancelAnimationFrame(frameId)
  }, [courseEditorStage, isAddCourseOpen, isSubmoduleDraftOpen, selectedSavedModelIndex, selectedSavedSubmodelIndex])

  useEffect(() => {
    if (!isAddCourseOpen) return undefined

    void loadBranchInstallmentPlanOptions()
    return undefined
  }, [isAddCourseOpen, loadBranchInstallmentPlanOptions])

  useEffect(() => {
    if (!isAddCourseOpen || addCourseStep !== 3) return undefined

    if (!branchInstallmentTemplates.length && !isBranchInstallmentTemplatesLoading) {
      void loadBranchInstallmentPlanOptions()
    }

    return undefined
  }, [addCourseStep, branchInstallmentTemplates.length, isAddCourseOpen, isBranchInstallmentTemplatesLoading, loadBranchInstallmentPlanOptions])

  const viewCourseInstallmentTemplate = useMemo(
    () => normalizeBranchInstallmentTemplate(viewCourse?.installmentTemplate || viewCourse?.branchInstallmentTemplate || null),
    [viewCourse],
  )
  const viewCourseModels = useMemo(
    () => buildBranchCourseHierarchySummary(viewCourse?.models || viewCourse?.courseModels || viewCourse?.modules || []),
    [viewCourse],
  )
  const viewCoursePaymentPlans = useMemo(
    () => buildBranchCoursePaymentPlanSelectionsFromRecord(viewCourse || {}),
    [viewCourse],
  )
  const viewCourseFinalFeeValue = useMemo(
    () => getBranchCourseFinalFeeValue(viewCourse || {}),
    [viewCourse],
  )

  const toggleViewCourseModule = (moduleId) => {
    setExpandedViewCourseModuleIds((current) => (
      current.includes(moduleId)
        ? current.filter((id) => id !== moduleId)
        : [...current, moduleId]
    ))
  }

  const openDeleteCourseConfirm = (course) => {
    setCourseDeleteTarget(course)
    setCourseActionError('')
    setOpenCourseActionMenuId('')
    setCourseActionMenuPosition({ top: 0, left: 0 })
  }

  const closeDeleteCourseConfirm = () => {
    setCourseDeleteTarget(null)
    setCourseActionError('')
  }

  const handleDeleteCourseConfirm = async () => {
    if (!courseDeleteTarget) return

    try {
      setIsCourseDeleting(true)
      const targetCourseId = resolveBranchCourseEditableId(courseDeleteTarget, branchCourseCards)
      await deleteBranchCourse(targetCourseId)
      const nextCards = branchCourseCards.filter((course) => String(course.id || '').trim() !== String(targetCourseId || '').trim())
      setBranchCourseCards(nextCards)
      const nextTotalPages = Math.max(1, Math.ceil(nextCards.length / BRANCH_COURSES_PER_PAGE))
      setBranchCoursePage((current) => Math.min(current, nextTotalPages))
      setCourseDeleteTarget(null)
    } catch (error) {
      if (Number(error?.status || error?.statusCode) === 404) {
        // A stale dashboard snapshot can outlive a course deleted elsewhere.
        // Refresh from the backend and remove the stale confirmation instead
        // of leaving a deleted course visible in the table.
        clearBranchCourseListCache()
        setCourseDeleteTarget(null)
        await loadBranchCourses()
        return
      }
      setCourseActionError(apiErrorMessage(error, 'Unable to delete course right now.'))
    } finally {
      setIsCourseDeleting(false)
    }
  }

  const handleAddCourseSubmit = async (event) => {
    event?.preventDefault()
    if (courseCalculations.pending || courseCalculations.error) {
      courseSaveIntentRef.current = false
      setAddCourseError(courseCalculations.error || "Please wait for course calculations to finish.")
      return
    }
    if (!courseSaveIntentRef.current) return
    courseSaveIntentRef.current = false
    if (isAddCourseSubmitLockedRef.current) return
    isAddCourseSubmitLockedRef.current = true
    const committedPaymentPlans = normalizeBranchCoursePaymentPlanSelections(addCourseForm.paymentPlans)
    const nextTouched = { ...addCourseTouched }
    COURSE_BASIC_FIELDS.forEach((field) => {
      nextTouched[field] = true
    })
    normalizeBranchCourseModels(addCourseForm.models).forEach((model, modelIndex) => {
      nextTouched[`model-${modelIndex}-name`] = true
      nextTouched[`model-${modelIndex}-submodels`] = true
        ; (model.submodels || []).forEach((submodel, submodelIndex) => {
          nextTouched[`model-${modelIndex}-submodel-${submodelIndex}-name`] = true
        })
    })
    nextTouched.paymentPlans = true
    setAddCourseTouched(nextTouched)

    if (Object.keys(addCourseVisibleBasicErrors).length > 0 || addCourseValidationErrors.hierarchy.modelsError) {
      setAddCourseStep(1)
      setAddCourseError(Object.values(addCourseVisibleBasicErrors)[0] || addCourseValidationErrors.hierarchy.modelsError || 'Please fill all required fields before saving.')
      isAddCourseSubmitLockedRef.current = false
      return
    }

    if (addCourseValidationErrors.hierarchy.models.some((modelErrors) => modelErrors.name || modelErrors.submodelsError || modelErrors.submodels.some((submodelErrors) => submodelErrors.name))) {
      setAddCourseStep(2)
      setAddCourseError(
        addCourseValidationErrors.hierarchy.models.find((modelErrors) => modelErrors.name)?.name ||
        addCourseValidationErrors.hierarchy.models.find((modelErrors) => modelErrors.submodelsError)?.submodelsError ||
        addCourseValidationErrors.hierarchy.models.find((modelErrors) => modelErrors.submodels.some((submodelErrors) => submodelErrors.name))?.submodels?.find((submodelErrors) => submodelErrors.name)?.name ||
        'Please fill all required fields before saving.',
      )
      isAddCourseSubmitLockedRef.current = false
      return
    }

    if (!committedPaymentPlans.length || addCoursePaymentPlanValidationError) {
      setAddCourseStep(3)
      setAddCourseError(addCoursePaymentPlanValidationError || 'Please select at least one payment plan.')
      isAddCourseSubmitLockedRef.current = false
      return
    }

    const hasInvalidCustomPaymentPlan = committedPaymentPlans.some(
      (plan) => plan.type === 'custom' && !String(plan.installmentCount || '').trim(),
    )

    if (hasInvalidCustomPaymentPlan) {
      setAddCourseStep(3)
      setAddCourseError('Custom payment plan requires a valid installment count.')
      isAddCourseSubmitLockedRef.current = false
      return
    }

    saveAddCoursePaymentPlans()
    setIsAddCourseSaving(true)
    try {
      const normalizedCourseCode = normalizeBranchCourseCode(addCourseForm.courseCode)
      // Only an explicitly opened edit form may issue PATCH. Duplicate code or
      // name in a new form must remain a validation error, not an auto-update.
      const editingTargetId = editingCourseId
        ? resolveBranchCourseEditableId(
            branchCourseCards.find((course) => String(course.id || '').trim() === String(editingCourseId || '').trim()) || { id: editingCourseId },
            branchCourseCards,
          )
        : ''
      const duplicateCourse = branchCourseCards.find(
        (course) =>
          String(course.id || '').trim() !== editingTargetId &&
          normalizeCourseNameKey(course.name) === normalizeCourseNameKey(addCourseForm.name),
      )
      const duplicateCourseCode = branchCourseCards.find(
        (course) =>
          String(course.id || '').trim() !== editingTargetId &&
          String(course.courseCode || '').replace(/[^A-Z0-9]/gi, '').trim().toLowerCase() ===
          String(normalizedCourseCode).replace(/[^A-Z0-9]/gi, '').trim().toLowerCase(),
      )

      if (duplicateCourseCode) {
        setAddCourseTouched((current) => ({ ...current, courseCode: true }))
        setAddCourseError('Course code already exists.')
        isAddCourseSubmitLockedRef.current = false
        return
      }

      if (duplicateCourse) {
        setAddCourseTouched((current) => ({ ...current, name: true }))
        setAddCourseError('Course already exists.')
        isAddCourseSubmitLockedRef.current = false
        return
      }

      const typedCourseType = String(addCourseForm.courseType || '').trim()
      const existingCourseType = courseTypeOptions.find(
        (courseType) => courseType.toLowerCase() === typedCourseType.toLowerCase(),
      )
      const payload = buildBranchCoursePayload({
        ...addCourseForm,
        // Reuse the existing spelling/casing when the user typed an existing
        // type instead of selecting it, so IT/it/It cannot create duplicates.
        courseType: existingCourseType || typedCourseType,
      })
      const savedCourse = editingTargetId
        ? await updateBranchCourse(editingTargetId, payload)
        : await createBranchCourse(payload)

      const nextModels = normalizeBranchCourseModels(
        savedCourse?.models || savedCourse?.courseModels || savedCourse?.modules || payload.models || [],
      )
      const normalizedCourse = {
        ...savedCourse,
        batches: Number(savedCourse?.batchCount ?? savedCourse?.batches ?? 0),
        students: Number(savedCourse?.studentCount ?? savedCourse?.students ?? 0),
        models: nextModels,
        courseModels: nextModels,
        modules: nextModels,
      }

      const nextCards = editingTargetId
        ? branchCourseCards.map((course) => (String(course.id || '').trim() === editingTargetId ? normalizedCourse : course))
        : [normalizedCourse, ...branchCourseCards]

      setBranchCourseCards(nextCards)
      setBranchCoursePage(1)
      setCourseSaveSuccess({
        title: editingTargetId ? 'Course updated' : 'Course created',
        message: editingTargetId
          ? 'The course details have been updated successfully.'
          : 'The course has been saved successfully.',
      })
      setIsAddCourseOpen(false)
      setAddCourseForm(createInitialBranchCourseForm())
      setAddCourseTouched({})
      setEditingCourseId('')
      setAddCourseStep(1)
    } catch (error) {
      const message = apiErrorMessage(error, 'Unable to save course right now.')
      const normalizedMessage = String(message).toLowerCase()
      if (normalizedMessage.includes('course code already exists')) {
        setAddCourseTouched((current) => ({ ...current, courseCode: true }))
        setAddCourseStep(1)
      } else if (normalizedMessage.includes('course name already exists') || normalizedMessage.includes('course already exists')) {
        setAddCourseTouched((current) => ({ ...current, name: true }))
        setAddCourseStep(1)
      }
      setAddCourseError(message)
    } finally {
      setIsAddCourseSaving(false)
      isAddCourseSubmitLockedRef.current = false
    }
  }

  const triggerAddCourseSubmit = () => {
    if (editingCourseId) {
      setIsCourseEditConfirmOpen(true)
      return
    }
    courseSaveIntentRef.current = true
    void handleAddCourseSubmit()
  }

  const confirmCourseEditSave = () => {
    setIsCourseEditConfirmOpen(false)
    courseSaveIntentRef.current = true
    void handleAddCourseSubmit()
  }

  const handleCourseBasicNext = () => {
    const nextTouched = { ...addCourseTouched }
    COURSE_BASIC_FIELDS.forEach((field) => {
      nextTouched[field] = true
    })
    setAddCourseTouched(nextTouched)

    if (Object.keys(addCourseValidationErrors.basic).length > 0) {
      setAddCourseError(Object.values(addCourseValidationErrors.basic)[0] || 'Please complete the basic course details.')
      setAddCourseStep(1)
      return
    }

    setAddCourseError('')
    setAddCourseStep(2)
    setCourseEditorStage('closed')
    setIsSubmoduleDraftOpen(false)
    setSelectedSavedModelIndex(0)
    setSelectedSavedSubmodelIndex(0)
    setIsCourseSubmoduleListExpanded(false)
  }

  const continueToCoursePaymentPlan = () => {
    setAddCourseError('')
    setAddCoursePaymentPlanSaveAttempted(false)
    setAddCourseStep(3)
    setCourseEditorStage('closed')
    setIsSubmoduleDraftOpen(false)
    setIsBulkSubmoduleDraftOpen(false)
    setSelectedSavedModelIndex(0)
    setSelectedSavedSubmodelIndex(0)
    setIsCourseSubmoduleListExpanded(false)
  }

  const saveCourseHierarchyAndContinue = () => {
    setSavedCourseHierarchy(addCourseHierarchy.map((model) => ({
      ...model,
      submodels: (model.submodels || []).map((submodel) => ({ ...submodel })),
    })))
    setIsCourseHierarchyNextConfirmOpen(false)
    continueToCoursePaymentPlan()
  }

  const discardCourseHierarchyAndContinue = () => {
    setAddCourseForm((current) => ({
      ...current,
      models: normalizeBranchCourseModels(savedCourseHierarchy),
    }))
    setIsCourseHierarchyNextConfirmOpen(false)
    continueToCoursePaymentPlan()
  }

  const handleCourseModulesNext = () => {
    const nextTouched = { ...addCourseTouched }
    normalizeBranchCourseModels(addCourseForm.models).forEach((model, modelIndex) => {
      nextTouched[`model-${modelIndex}-name`] = true
      nextTouched[`model-${modelIndex}-submodels`] = true
        ; (model.submodels || []).forEach((_, submodelIndex) => {
          nextTouched[`model-${modelIndex}-submodel-${submodelIndex}-name`] = true
        })
    })
    setAddCourseTouched(nextTouched)

    if (isSubmoduleDraftOpen) {
      setAddCourseError('Please save or cancel the current submodule before continuing.')
      setAddCourseStep(2)
      return
    }

    const validationErrors = createBranchCourseErrors(addCourseForm)
    const hasHierarchyErrors = Boolean(
      validationErrors.hierarchy.modelsError ||
      validationErrors.hierarchy.models.some(
        (modelErrors) =>
          modelErrors.name ||
          modelErrors.submodelsError ||
          modelErrors.submodels.some((submodelErrors) => submodelErrors.name),
      ),
    )

    if (hasHierarchyErrors) {
      setAddCourseError(
        validationErrors.hierarchy.models.find((modelErrors) => modelErrors.name)?.name ||
        validationErrors.hierarchy.models.find((modelErrors) => modelErrors.submodelsError)?.submodelsError ||
        validationErrors.hierarchy.models.find((modelErrors) => modelErrors.submodels.some((submodelErrors) => submodelErrors.name))?.submodels?.find((submodelErrors) => submodelErrors.name)?.name ||
        validationErrors.hierarchy.modelsError ||
        'Please complete the module tree before continuing.',
      )
      setAddCourseStep(2)
      return
    }

    const currentHierarchy = normalizeBranchCourseModels(addCourseForm.models)
    const committedHierarchy = normalizeBranchCourseModels(savedCourseHierarchy)
    const hasUnsavedHierarchyChanges = JSON.stringify(currentHierarchy) !== JSON.stringify(committedHierarchy)

    if (hasUnsavedHierarchyChanges) {
      setIsCourseHierarchyNextConfirmOpen(true)
      return
    }

    continueToCoursePaymentPlan()
  }

  useEffect(() => {
    if (!isAddCourseOpen) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeAddCourseModal()
      }
    }

    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isAddCourseOpen])

  useEffect(() => {
    if (!isPaymentPlanDropdownOpen) return undefined

    const onPointerDown = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (paymentPlanDropdownRef.current?.contains(target)) return
      setIsPaymentPlanDropdownOpen(false)
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsPaymentPlanDropdownOpen(false)
      }
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isPaymentPlanDropdownOpen])

  useEffect(() => {
    if (!isStudentBatchDropdownOpen) return undefined

    const onPointerDown = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (studentBatchDropdownRef.current?.contains(target)) return
      setIsStudentBatchDropdownOpen(false)
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setIsStudentBatchDropdownOpen(false)
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isStudentBatchDropdownOpen])

  useEffect(() => {
    if (!viewCourse) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeViewCourseDrawer()
      }
    }

    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [viewCourse])

  // ── Student helpers ──
  const branchId = branchProfile?.id || branchProfile?.branchId || branchData?.id || branchData?.branchId || ''
  const branchCode = branchProfile?.branchId || branchProfile?.branchCode || ''
  const branchStudentScope = useMemo(() => ({
    id: branchId,
    branchId,
    branchCode,
  }), [branchId, branchCode])
  const branchStudentScopeKey = `${branchStudentScope.id || ''}:${branchStudentScope.branchCode || ''}`
  const [loadedBranchStudentScopeKey, setLoadedBranchStudentScopeKey] = useState('')
  const isPaymentSummaryLoading = isBranchStudentsLoading
    || loadedBranchStudentScopeKey !== branchStudentScopeKey
    || (!branchStudentScope.id && !branchStudentScope.branchCode)
  const isBranchDashboardOverviewLoading = isDashboardRefreshing || isPaymentSummaryLoading || isBranchCoursesLoading || isBranchBatchesLoading
  const storedPaymentHistoryRecords = useMemo(() => {
    const scopedRecords = loadBranchPaymentHistoryEntries(branchStudentScope)
    if (scopedRecords.length > 0) {
      return scopedRecords
    }

    const allRecords = loadBranchPaymentHistoryEntries('')
    const branchStudentIds = new Set(
      branchStudents
        .map((student) => String(student.studentId || '').trim())
        .filter(Boolean),
    )

    return allRecords.filter((record) => branchStudentIds.has(String(record.studentId || '').trim()))
  }, [branchStudentScope, branchStudents])

  const reloadBranchStudents = useCallback(async () => {
    if (admissionOnlyMode) {
      setBranchStudents([])
      return []
    }
    const requestId = branchStudentReloadRequestRef.current + 1
    branchStudentReloadRequestRef.current = requestId

    if (!branchStudentScope.id && !branchStudentScope.branchCode) {
      if (requestId === branchStudentReloadRequestRef.current) {
        setIsBranchStudentsLoading(false)
        setLoadedBranchStudentScopeKey(branchStudentScopeKey)
      }
      return []
    }

    setIsBranchStudentsLoading(true)
    try {
      // Course Completion is derived from the backend's academic/project
      // progress snapshot. Do not omit that snapshot on the main Students
      // table, otherwise a 100% course is rendered as In Progress.
      const shouldIncludeProgress = activeSection === 'students' || activeSection === 'completed-students'
      const freshRecords = await refreshBranchStudents(branchStudentScope, { includeProgress: shouldIncludeProgress })
      if (requestId === branchStudentReloadRequestRef.current) {
        setBranchStudents(freshRecords)
      }
      return freshRecords
    } catch (error) {
      console.error('Failed to refresh branch students from backend:', error)
      if (requestId === branchStudentReloadRequestRef.current) {
        setBranchStudents([])
      }
      return []
    } finally {
      if (requestId === branchStudentReloadRequestRef.current) {
        setIsBranchStudentsLoading(false)
        setLoadedBranchStudentScopeKey(branchStudentScopeKey)
      }
    }
  }, [activeSection, admissionOnlyMode, branchStudentScope, branchStudentScopeKey])

  useEffect(() => {
    const refreshBranchDashboardData = (payload = {}) => {
      const currentBranchId = String(
        branchProfile?.id || branchProfile?.branchId || branchData?.id || branchData?.branchId || '',
      ).trim()
      if (payload?.branchId && currentBranchId && String(payload.branchId) !== currentBranchId) return

      setBranchRealtimeRefreshToken((value) => value + 1)
      void branchAttendanceRef.current?.refresh?.()
      void Promise.allSettled([
        reloadBranchStudents(),
        loadBranchCourses(),
        loadBranchNotifications({ force: true }),
        loadFacultyTodayWorkEntries(),
      ])
    }

    const unsubscribe = subscribeEvent(
      BRANCH_ADMIN_DASHBOARD_EVENTS.INVALIDATED,
      refreshBranchDashboardData,
    )
    return () => unsubscribe?.()
  }, [
    branchData?.branchId,
    branchData?.id,
    branchProfile?.branchId,
    branchProfile?.id,
    loadBranchCourses,
    loadBranchNotifications,
    loadFacultyTodayWorkEntries,
    reloadBranchStudents,
    subscribeEvent,
  ])
  const refreshBranchDashboard = useCallback(async () => {
    if (isDashboardRefreshing) return

    setIsDashboardRefreshing(true)
    try {
      const scopeId = String(
        branchProfile?.id || branchProfile?.branchId || branchData?.id || branchData?.branchId || '',
      ).trim()

      await Promise.allSettled([
        reloadBranchStudents(),
        loadApprovedDiscontinuationRequests({ force: true }),
        loadBranchCourses(),
        loadBranchBatches(scopeId),
        loadFacultyList(),
        loadFacultyTodayWorkEntries(),
      ])
    } finally {
      setIsDashboardRefreshing(false)
    }
  }, [
    branchData?.branchId,
    branchData?.id,
    branchProfile?.branchId,
    branchProfile?.id,
    isDashboardRefreshing,
    loadApprovedDiscontinuationRequests,
    loadBranchBatches,
    loadBranchCourses,
    loadFacultyList,
    loadFacultyTodayWorkEntries,
    reloadBranchStudents,
  ])

  useEffect(() => {
    if (admissionOnlyMode) return undefined
    void loadFacultyTodayWorkEntries()

    const handleTodayWorkChanged = () => {
      void loadFacultyTodayWorkEntries()
    }

    const handleStorageChanged = (event) => {
      if (event?.key === FACULTY_TODAY_WORK_SYNC_KEY || event?.key === BRANCH_STUDENTS_KEY) {
        void loadFacultyTodayWorkEntries()
        void reloadBranchStudents()
      }
    }

    window.addEventListener(FACULTY_TODAY_WORK_SYNC_EVENT, handleTodayWorkChanged)
    window.addEventListener('storage', handleStorageChanged)

    return () => {
      window.removeEventListener(FACULTY_TODAY_WORK_SYNC_EVENT, handleTodayWorkChanged)
      window.removeEventListener('storage', handleStorageChanged)
    }
  }, [admissionOnlyMode, loadFacultyTodayWorkEntries, reloadBranchStudents])

const studentCourseOptions = useMemo(() => {
  return branchCourseCards
    .map((course) => {
      const id = String(course?.id || '').trim()
      const name = String(course?.name || '').trim()
      if (!id || !name) return null

      return {
        id,
        name,
        courseCode: String(course?.courseCode || '').trim(),
        mode: String(course?.mode || '').trim(),
        duration: String(course?.duration ?? '').trim(),
        hours: String(course?.hours ?? '').trim(),
        amount: normalizeBranchStudentCourseAmount(course),
        assignedFaculty: normalizeBranchStudentCourseFacultyOptions(course),

        // Course-ku already configured payment plans
        paymentPlans: normalizeBranchCoursePaymentPlanSelections(
          course?.paymentPlans ||
          course?.paymentPlanSelections ||
          course?.installmentPlans ||
          []
        ),
      }
    })
    .filter(Boolean)
}, [branchCourseCards])

  const selectedStudentCourse = useMemo(
    () => studentCourseOptions.find((course) => String(course.id || '').trim() === String(studentForm.courseId || '').trim()) || null,
    [studentCourseOptions, studentForm.courseId],
  )

  const selectedStudentCourseAmount = useMemo(
    () => String(selectedStudentCourse?.amount || studentForm.courseAmount || '').trim(),
    [selectedStudentCourse, studentForm.courseAmount],
  )

  const leadPaymentCreditAmount = useMemo(() => {
    if (!admissionOnlyMode) return 0
    const status = String(admissionLead?.paymentStatus || '').trim().toUpperCase()
    if (!['INITIAL_PAYMENT', 'PARTIALLY_PAID', 'PAID'].includes(status)) return 0
    const amount = Number(String(admissionLead?.paymentAmount ?? '').replace(/,/g, ''))
    return Number.isFinite(amount) && amount > 0 ? amount : 0
  }, [admissionLead?.paymentAmount, admissionLead?.paymentStatus, admissionOnlyMode])

  const selectedStudentTuitionAmount = useMemo(() => {
    const summary = getStudentDiscountSummary({
      totalCourseAmount: selectedStudentCourseAmount,
      discountType: studentForm.discountType,
      discountValue: studentForm.discountValue,
    })
    return Number.isFinite(summary.finalCourseAmount) ? String(summary.finalCourseAmount) : ''
  }, [selectedStudentCourseAmount, studentForm.discountType, studentForm.discountValue])

  const selectedStudentFinalAmount = useMemo(() => {
    const tuitionAmount = Number(selectedStudentTuitionAmount)
    if (!Number.isFinite(tuitionAmount)) return ''
    return String(Math.max(0, tuitionAmount - leadPaymentCreditAmount))
  }, [leadPaymentCreditAmount, selectedStudentTuitionAmount])

  const selectedStudentDiscountSummary = useMemo(
    () => getStudentDiscountSummary({
      totalCourseAmount: selectedStudentCourseAmount,
      discountType: studentForm.discountType,
      discountValue: studentForm.discountValue,
    }),
    [selectedStudentCourseAmount, studentForm.discountType, studentForm.discountValue],
  )

  const parallelStudentScheduleContext = useMemo(() => {
    if (studentArrangementType !== 'PARALLEL' || studentSelectedCourseIds.length < 2) return null

    const ranges = studentSelectedCourseIds.map((courseId) => {
      const course = studentCourseOptions.find((item) => String(item.id) === String(courseId)) || {}
      const draft = String(studentForm.courseId || '') === String(courseId)
        ? studentForm
        : (studentCourseDrafts[courseId] || {})
      const startDate = String(draft.courseStartDate || '').trim()
      const durationMatch = String(course.duration || '').match(/[0-9]+(?:\.[0-9]+)?/)
      const durationMonths = durationMatch ? Number(durationMatch[0]) : 0
      const endDate = String(draft.courseEndDate || '').trim() || (
        startDate && durationMonths ? addMonthsToDateString(startDate, durationMonths) : ''
      )
      return { startDate, endDate }
    })

    const starts = ranges.map((range) => range.startDate).filter(Boolean).sort()
    const ends = ranges.map((range) => range.endDate).filter(Boolean).sort()
    const combinedStartDate = starts[0] || ''
    const combinedEndDate = ends[ends.length - 1] || ''
    if (!combinedStartDate || !combinedEndDate) return null

    const start = new Date(`${combinedStartDate}T00:00:00`)
    const end = new Date(`${combinedEndDate}T00:00:00`)
    const durationDays = Math.max(0, Math.round((end.getTime() - start.getTime()) / 86400000))
    const deadline = addDaysToDateString(combinedStartDate, Math.ceil(durationDays * 0.7))

    return { combinedStartDate, combinedEndDate, deadline }
  }, [studentArrangementType, studentCourseDrafts, studentCourseOptions, studentForm, studentSelectedCourseIds])

  useEffect(() => {
    if (!isStudentFormOpen || !studentForm.courseId || !selectedStudentCourse?.name) return

    const selectedCourseId = String(studentForm.courseId).trim().toLowerCase()
    setStudentCourseSearch((current) => {
      const currentValue = String(current || '').trim().toLowerCase()
      return !currentValue || currentValue === selectedCourseId
        ? String(selectedStudentCourse.name).trim()
        : current
    })
  }, [isStudentFormOpen, selectedStudentCourse, studentForm.courseId])

  const studentCourseSearchResults = useMemo(() => {
    const query = String(studentCourseSearch || '').trim().toLowerCase()
    if (studentFormMode === 'view' || !studentCourseSearchFocused) return []

    const selectedCourseValues = [
      selectedStudentCourse?.id,
      selectedStudentCourse?.courseCode,
      selectedStudentCourse?.name,
    ]
      .map((value) => String(value || '').trim().toLowerCase())
      .filter(Boolean)

    // Keep the picker closed after a course has been selected.
    if (studentForm.courseId && selectedCourseValues.includes(query)) return []

    return (query ? studentCourseOptions.filter((course) => [course.id, course.courseCode, course.name]
      .some((value) => String(value || '').trim().toLowerCase().includes(query))) : studentCourseOptions)
      .slice(0, 8)
  }, [selectedStudentCourse, studentCourseOptions, studentCourseSearch, studentCourseSearchFocused, studentForm.courseId, studentFormMode])
  const currentStudentSeatKeys = useMemo(() => (
    studentFormMode === 'edit'
      ? getStudentSeatKeys(studentForm)
      : []
  ), [studentForm, studentFormMode])
  const selectedStudentCourseBatchOptions = useMemo(() => {
    const courseId = String(studentForm.courseId || '').trim()
    if (!courseId) return []
    const selectedSchedule = String(studentForm.classSchedule || '').trim().toUpperCase()
    const selectedMode = String(studentForm.courseMode || '').trim().toUpperCase()

    return branchBatchGroups
      .filter((group) => String(group?.courseId || group?.branchCourseId || '').trim() === courseId)
      .flatMap((group, groupIndex) => {
        const batches = Array.isArray(group?.batches) ? group.batches : []
        return batches
          .map((batch, batchIndex) => {
            const batchId = String(batch?.batchId || batch?.id || '').trim()
            const batchName = String(batch?.batchName || '').trim()
            if (!batchId && !batchName) return null
            if (selectedSchedule && String(batch?.weekType || '').trim().toUpperCase() !== (selectedSchedule === 'WEEKDAY' ? 'WEEKDAY' : selectedSchedule === 'WEEKEND' ? 'WEEKEND' : selectedSchedule)) return null
            if (selectedMode && String(batch?.mode || '').trim().toUpperCase() !== selectedMode) return null
            if (String(batch?.status || group?.status || 'ACTIVE').trim().toUpperCase() !== 'ACTIVE') return null

            const batchSourceId = String(batch?.id || '').trim()
            const selectionKey = [
              String(group?.batchGroupId || group?.id || '').trim(),
              batchSourceId || batchId || batchName || `batch-${batchIndex}`,
              `option-${groupIndex}-${batchIndex}`,
            ].filter(Boolean).join('::')
            const batchTiming = formatStudentBatchTiming(batch)
            const seatSummary = getBatchSeatSummary({
              batchId,
              batchName,
              batchTiming,
              batchGroupId: String(group?.batchGroupId || group?.id || '').trim(),
              totalSeats: batch?.totalSeats || 0,
              currentCycleId: batch?.currentCycleId || group?.currentCycleId || '',
              activeStudentCount: batch?.activeStudentCount ?? group?.activeStudentCount ?? 0,
              courseId: String(group?.courseId || group?.branchCourseId || '').trim(),
              courseName: String(group?.courseName || '').trim(),
              facultyId: String(group?.facultyId || group?.branchFacultyId || '').trim(),
              facultyName: String(group?.facultyName || '').trim(),
            }, branchStudents, currentStudentSeatKeys)
            const baseLabel = batchName || batchId || 'Batch'
            const seatLabel = seatSummary.totalSeats
              ? `${seatSummary.availableSeats} of ${seatSummary.totalSeats} seats left`
              : 'No seats configured'
            return {
              id: batchSourceId || batchId || batchName,
              selectionKey,
              value: batchId || batchName,
              batchId: batchId || batchName,
              batchName: batchName || batchId,
              batchTiming,
              batchGroupId: String(group?.batchGroupId || group?.id || '').trim(),
              courseId: String(group?.courseId || group?.branchCourseId || '').trim(),
              courseName: String(group?.courseName || '').trim(),
              facultyId: String(group?.facultyId || group?.branchFacultyId || '').trim(),
              facultyName: String(group?.facultyName || '').trim(),
              facultyEmail: String(group?.facultyEmail || '').trim(),
              facultyPhone: String(group?.facultyPhone || '').trim(),
              totalSeats: seatSummary.totalSeats,
              usedSeats: seatSummary.usedSeats,
              availableSeats: seatSummary.availableSeats,
              isFull: seatSummary.isFull,
              isSelectable: seatSummary.availableSeats > 0,
              currentCycleId: batch?.currentCycleId || group?.currentCycleId || '',
              courseStartDate: batch?.courseStartDate || '',
              courseEndDate: batch?.courseEndDate || '',
              weekType: batch?.weekType || '',
              mode: batch?.mode || '',
              label: `${baseLabel} - ${batchTiming || 'No timing'} (${seatLabel})`,
            }
          })
          .filter(Boolean)
      })
      .sort((left, right) => String(left.batchId || left.batchName || '').localeCompare(String(right.batchId || right.batchName || '')))
  }, [branchBatchGroups, branchStudents, currentStudentSeatKeys, studentForm.classSchedule, studentForm.courseId, studentForm.courseMode, studentFormMode])

  const selectedStudentBatchOption = useMemo(
    () => selectedStudentCourseBatchOptions.find((batch) => {
      const currentSelectionKey = String(studentForm.batchSelectionKey || '').trim().toLowerCase()
      const currentBatchId = String(studentForm.batchId || '').trim().toLowerCase()
      const currentBatchName = String(studentForm.batchName || '').trim().toLowerCase()
      const currentBatchTiming = String(studentForm.batchTiming || '').trim().toLowerCase()
      if (currentSelectionKey && String(batch.selectionKey || '').trim().toLowerCase() === currentSelectionKey) {
        return true
      }
      if (currentSelectionKey) return false
      if (!currentBatchId && !currentBatchName && !currentBatchTiming) return false
      return (
        String(batch.batchId || '').trim().toLowerCase() === currentBatchId ||
        String(batch.batchName || '').trim().toLowerCase() === currentBatchName ||
        String(batch.batchTiming || '').trim().toLowerCase() === currentBatchTiming
      )
    }) || null,
    [selectedStudentCourseBatchOptions, studentForm.batchId, studentForm.batchName, studentForm.batchSelectionKey, studentForm.batchTiming],
  )

  useEffect(() => {
    if (admissionOnlyMode || !isStudentFormOpen || studentFormMode === 'view') return undefined
    let active = true
    request('/institute-leaves').then((response) => {
      if (!active) return
      setInstituteLeaves(response?.data?.leaves || response?.leaves || [])
    }).catch(() => { if (active) setInstituteLeaves([]) })
    return () => { active = false }
  }, [admissionOnlyMode, isStudentFormOpen, studentFormMode])

  useEffect(() => {
    if (!isStudentFormOpen || studentFormMode === 'view' || !selectedStudentBatchOption) return
    const nextEndDate = calculateBatchCourseEndDate(
      studentForm.courseStartDate,
      String(selectedStudentBatchOption.weekType || studentForm.classSchedule || '').trim().toUpperCase(),
      String(selectedStudentBatchOption.mode || studentForm.courseMode || '').trim().toUpperCase(),
      selectedStudentCourse?.hours || selectedStudentCourse?.duration,
      selectedStudentBatchOption,
      instituteLeaves,
    )
    if (nextEndDate && nextEndDate !== studentForm.courseEndDate) {
      setStudentForm((current) => ({ ...current, courseEndDate: nextEndDate }))
    }
  }, [instituteLeaves, isStudentFormOpen, selectedStudentBatchOption, selectedStudentCourse, studentForm.classSchedule, studentForm.courseEndDate, studentForm.courseMode, studentForm.courseStartDate, studentFormMode])

  const hasSelectableStudentBatchOption = useMemo(
    () => selectedStudentCourseBatchOptions.some((batch) => batch.isSelectable),
    [selectedStudentCourseBatchOptions],
  )
  const batchAlreadyStartedMessage = studentFormMode === 'add' && selectedStudentBatchOption?.courseStartDate && getTodayValue() > selectedStudentBatchOption.courseStartDate
    ? 'This batch has already started.'
    : ''

  const hasStudentCreationSetup = useMemo(() => {
    const hasAnyCourse = studentCourseOptions.length > 0
    const hasAnyFaculty = Array.isArray(branchFacultyRecords) && branchFacultyRecords.some((faculty) => {
      const facultyId = String(faculty?.id || faculty?.facultyId || faculty?.facultyUserId || faculty?.userId || '').trim()
      const facultyName = String(faculty?.name || faculty?.facultyName || '').trim()
      return Boolean(facultyId || facultyName)
    })
    const hasAnyBatch = Array.isArray(branchBatchGroups) && branchBatchGroups.some((group) => {
      const batches = Array.isArray(group?.batches) ? group.batches : []
      return batches.length > 0 || Boolean(String(group?.batchId || group?.batchName || '').trim())
    })

    return hasAnyCourse && hasAnyFaculty && hasAnyBatch
  }, [branchBatchGroups, branchFacultyRecords, studentCourseOptions])

  useEffect(() => {
    if (!isStudentFormOpen || studentFormMode === 'view') return undefined
    void loadBranchInstallmentPlanOptions()
    return undefined
  }, [isStudentFormOpen, loadBranchInstallmentPlanOptions, studentFormMode])

  const selectedStudentCoursePaymentPlans = useMemo(
    () => {
      const coursePlans = Array.isArray(selectedStudentCourse?.paymentPlans)
        ? selectedStudentCourse.paymentPlans
        : []
      const mergedPlans = normalizeBranchCoursePaymentPlanSelections(coursePlans)
      const seenNames = new Set()

      return mergedPlans.filter((plan) => {
        const name = String(plan?.templateName || '').trim().replace(/\s+/g, ' ').toLowerCase()
        if (name && seenNames.has(name)) return false
        if (name) seenNames.add(name)
        return true
      })
    },
    [selectedStudentCourse],
  )

  const selectedStudentPaymentPlan = useMemo(
    () =>
      selectedStudentCoursePaymentPlans.find(
        (plan) =>
          String(plan.id || '').trim() ===
          String(studentForm.paymentPlanId || '').trim(),
      ) || null,
    [selectedStudentCoursePaymentPlans, studentForm.paymentPlanId],
  )

  // A multi-course enrolment uses the plan selected in the combined summary.
  // Keep the same schedule calculation used by a single-course enrolment, but
  // calculate it against the combined course amount.
  const selectedStudentSchedulePaymentPlan = useMemo(() => {
    if (studentSelectedCourseIds.length < 2) return selectedStudentPaymentPlan

    const paymentCourseIds = studentArrangementType === 'SEQUENTIAL' && studentFirstCourseId
      ? [studentFirstCourseId]
      : studentSelectedCourseIds
    const combinedPlans = paymentCourseIds
      .flatMap((courseId) => {
        const course = studentCourseOptions.find((item) => String(item.id) === String(courseId))
        return Array.isArray(course?.paymentPlans) ? course.paymentPlans : []
      })
      .filter((plan) => plan?.id)

    return combinedPlans.find(
      (plan) => String(plan.id) === String(studentCombinedPaymentPlanId),
    ) || null
  }, [selectedStudentPaymentPlan, studentArrangementType, studentCombinedPaymentPlanId, studentCourseOptions, studentFirstCourseId, studentSelectedCourseIds])

  const studentScheduleAmount = useMemo(() => {
    if (studentSelectedCourseIds.length < 2) return selectedStudentTuitionAmount

    const amountCourseIds = studentArrangementType === 'SEQUENTIAL' && studentFirstCourseId
      ? [studentFirstCourseId]
      : studentSelectedCourseIds
    return String(amountCourseIds.reduce((sum, courseId) => {
      const draft = String(studentForm.courseId || '') === String(courseId)
        ? studentForm
        : (studentCourseDrafts[courseId] || {})
      return sum + getAllocatedStudentDiscount(courseId, draft, studentSelectedCourseIds, studentArrangementType, studentCommonDiscount, 0).finalCourseAmount
    }, 0))
  }, [selectedStudentTuitionAmount, studentArrangementType, studentCommonDiscount, studentCourseDrafts, studentFirstCourseId, studentForm, studentSelectedCourseIds])

  const studentInstallmentCount = useMemo(() => {
    if (!selectedStudentSchedulePaymentPlan) return 0

    const count = Number(
      selectedStudentSchedulePaymentPlan.installmentCount ||
      selectedStudentSchedulePaymentPlan.installments?.length ||
      0,
    )

    return Number.isFinite(count) && count > 0 ? count : 0
  }, [selectedStudentSchedulePaymentPlan])

  const studentInstallmentAmounts = useMemo(() => {
    const total = Number(
      String(studentScheduleAmount || '').replace(/,/g, ''),
    )

    if (!total || !studentInstallmentCount) return []

    return buildStudentInstallmentAmounts(total, studentInstallmentCount).map((amount) => Number(amount))
  }, [studentInstallmentCount, studentScheduleAmount])

  const studentInstallmentBalanceRows = useMemo(() => {
    let remainingCredit = admissionOnlyMode ? leadPaymentCreditAmount : 0
    return studentInstallmentAmounts.map((amount) => {
      const creditApplied = Math.min(Number(amount || 0), remainingCredit)
      remainingCredit -= creditApplied
      return {
        amountDue: Math.max(Number(amount || 0) - creditApplied, 0),
        creditApplied,
      }
    })
  }, [admissionOnlyMode, leadPaymentCreditAmount, studentInstallmentAmounts])

  const studentInstallmentSchedule = useMemo(() => {
    const isParallelPackage = studentArrangementType === 'PARALLEL' && studentSelectedCourseIds.length >= 2
    const courseAmounts = studentSelectedCourseIds.map((courseId) => {
      const course = studentCourseOptions.find((item) => String(item.id) === String(courseId))
      const draft = String(studentForm.courseId || '') === String(courseId)
        ? studentForm
        : (studentCourseDrafts[courseId] || {})
      return {
        courseId: String(courseId),
        courseName: course?.name || draft.courseName || String(courseId),
        amount: getAllocatedStudentDiscount(courseId, draft, studentSelectedCourseIds, studentArrangementType, studentCommonDiscount, 0).finalCourseAmount,
      }
    })
    const totalCourseAmount = courseAmounts.reduce((sum, course) => sum + course.amount, 0)

    return studentInstallmentAmounts.map((amount, index) => {
      let allocatedTotal = 0
      const courseAllocations = isParallelPackage
        ? courseAmounts.map((course, courseIndex) => {
          const allocatedAmount = courseIndex === courseAmounts.length - 1
            ? Math.max(Number(amount) - allocatedTotal, 0)
            : Math.round((Number(amount) * course.amount) / Math.max(totalCourseAmount, 1))
          allocatedTotal += allocatedAmount
          return {
            courseId: course.courseId,
            courseName: course.courseName,
            courseAmount: course.amount,
            allocatedAmount,
            paidAmount: 0,
          }
        })
        : []

      return {
        installmentNumber: index + 1,
        amount,
        dueDate: studentInstallmentDueDates[index] || '',
        ...(isParallelPackage ? { courseAllocations } : {}),
      }
    })
  }, [studentArrangementType, studentCommonDiscount, studentCourseDrafts, studentCourseOptions, studentForm, studentInstallmentAmounts, studentInstallmentDueDates, studentSelectedCourseIds])

  const studentInstallmentDueDateKey = studentInstallmentDueDates.join('|')

  useEffect(() => {
    const mode = studentForm.feeScheduleMode || 'BEFORE_70_PERCENT'
    if (
      !isStudentFormOpen ||
      studentFormMode === 'view' ||
      mode === 'CUSTOM_DATES' ||
      !selectedStudentCourse?.id ||
      !selectedStudentBatchOption?.batchId ||
      !studentInstallmentAmounts.length
    ) {
      return undefined
    }

    if (parallelStudentScheduleContext) {
      const nextDueDates = buildInstallmentDueDatesUntil(
          studentInstallmentCount,
          studentForm.admissionDate || parallelStudentScheduleContext.combinedStartDate,
          parallelStudentScheduleContext.deadline,
        )
      setStudentInstallmentDueDates((current) => current.join('|') === nextDueDates.join('|') ? current : nextDueDates)
      setStudentForm((current) => current.feePaymentDeadline === parallelStudentScheduleContext.deadline
        ? current
        : { ...current, feePaymentDeadline: parallelStudentScheduleContext.deadline })
      return undefined
    }

    const previewKey = JSON.stringify([
      branchId,
      selectedStudentCourse.id,
      selectedStudentBatchOption.batchId,
      mode,
      studentForm.admissionDate,
      studentForm.courseStartDate,
      studentForm.courseMode,
      studentScheduleAmount,
      studentInstallmentAmounts,
      studentInstallmentDueDateKey,
      studentInstallmentDatesCustomized,
    ])
    if (studentFeePreviewKeyRef.current === previewKey) return undefined
    studentFeePreviewKeyRef.current = previewKey

    let cancelled = false
    const preview = async () => {
      try {
        const result = await previewBranchStudentFeePlan({
          branchId,
          courseId: selectedStudentCourse.id,
          batchId: selectedStudentBatchOption.batchId,
          admissionDate: studentForm.admissionDate,
          courseStartDate: studentForm.courseStartDate || selectedStudentBatchOption.courseStartDate,
          courseMode: studentForm.courseMode || selectedStudentBatchOption.mode,
          courseAmount: studentScheduleAmount,
          feeScheduleMode: mode,
          feeFirstPaymentDate: studentForm.feeFirstPaymentDate || studentForm.admissionDate,
          ...(admissionOnlyMode && admissionLead ? { sourceLeadId: admissionLead.id } : {}),
          installmentSchedule: studentInstallmentAmounts.map((amount, index) => ({
            installmentNumber: index + 1,
            amount,
            dueDate: studentInstallmentDueDates[index] || '',
          })),
          preserveInstallmentDates: studentInstallmentDatesCustomized,
        })

        if (cancelled || !result) return
        const previewDates = Array.isArray(result.installmentSchedule)
          ? result.installmentSchedule.map((installment) => installment?.dueDate || '')
          : []
        setStudentInstallmentDueDates(previewDates)
        setStudentForm((current) => ({
          ...current,
          fee70ProgressDate: result.fee70ProgressDate || '',
          fee70TargetHours: result.fee70TargetHours ?? '',
          feePaymentDeadline: result.feePaymentDeadline || '',
          feeFirstPaymentDate: result.feeFirstPaymentDate || current.feeFirstPaymentDate || current.admissionDate,
        }))
      } catch (error) {
        if (!cancelled) {
          console.warn('Student fee schedule preview failed:', error)
          setStudentFormError(error?.message || 'Installment dates must be on or before the 70% payment deadline.')
        }
      }
    }

    void preview()
    return () => {
      cancelled = true
    }
  }, [
    branchId,
    isStudentFormOpen,
    selectedStudentBatchOption?.batchId,
    selectedStudentBatchOption?.courseStartDate,
    selectedStudentBatchOption?.mode,
    selectedStudentCourse?.id,
    studentScheduleAmount,
    studentForm.admissionDate,
    studentForm.courseMode,
    studentForm.courseStartDate,
    studentForm.feeFirstPaymentDate,
    studentForm.feeScheduleMode,
    studentFormMode,
    studentInstallmentAmounts,
    studentInstallmentCount,
    studentInstallmentDatesCustomized,
    studentInstallmentDueDateKey,
    parallelStudentScheduleContext,
  ])

  useEffect(() => {
    if (!studentInstallmentCount) {
      setStudentInstallmentDueDates([])
      return
    }

    const editSnapshot = studentEditDueDatesRef.current
    if (
      studentFormMode === 'edit' &&
      editSnapshot?.recordId === String(studentForm.recordId || '').trim()
    ) {
      if (editSnapshot.admissionDate === studentForm.admissionDate) {
        setStudentInstallmentDueDates(
          editSnapshot.dueDates.length
            ? editSnapshot.dueDates
            : buildInstallmentDueDates(studentInstallmentCount, studentForm.admissionDate),
        )
        return
      }

      studentEditDueDatesRef.current = {
        ...editSnapshot,
        admissionDate: studentForm.admissionDate,
      }
      setStudentInstallmentDueDates(
        buildInstallmentDueDates(studentInstallmentCount, studentForm.admissionDate),
      )
      return
    }

    setStudentInstallmentDueDates(
      parallelStudentScheduleContext
        ? buildInstallmentDueDatesUntil(
          studentInstallmentCount,
          studentForm.admissionDate || parallelStudentScheduleContext.combinedStartDate,
          parallelStudentScheduleContext.deadline,
        )
        : buildInstallmentDueDates(studentInstallmentCount, studentForm.admissionDate || getTodayValue()),
    )
  }, [parallelStudentScheduleContext, studentForm.admissionDate, studentForm.recordId, studentFormMode, studentInstallmentCount])

  const handleStudentCourseChange = (courseId) => {
    const nextCourseId = String(courseId || '').trim()

    if (!nextCourseId) {
      setStudentCourseSearch('')
      return
    }
    if (String(studentForm.courseId || '') === nextCourseId) {
      const currentCourse = studentCourseOptions.find((course) => String(course.id || '').trim() === nextCourseId)
      setStudentCourseSearch(String(currentCourse?.name || nextCourseId).trim())
      return
    }

    const nextCourse = studentCourseOptions.find((course) => String(course.id || '').trim() === nextCourseId) || null
    const nextPaymentPlans = Array.isArray(nextCourse?.paymentPlans) ? nextCourse.paymentPlans : []

    const draftFromForm = (current) => ({
      courseId: current.courseId,
      courseName: current.courseName,
      batchGroupId: current.batchGroupId,
      batchId: current.batchId,
      batchName: current.batchName,
      batchTiming: current.batchTiming,
      classSchedule: current.classSchedule,
      courseStartDate: current.courseStartDate,
      courseEndDate: current.courseEndDate,
      courseMode: current.courseMode,
      facultyId: current.facultyId,
      facultyName: current.facultyName,
      facultyEmail: current.facultyEmail,
      facultyPhone: current.facultyPhone,
      courseAmount: current.courseAmount,
      studentDiscountAmount: current.studentDiscountAmount,
       discountType: current.discountType,
       discountValue: current.discountValue,
       discountAmount: current.discountAmount,
       finalCourseAmount: current.finalCourseAmount,
      paymentPlan: current.paymentPlan,
      paymentPlanId: current.paymentPlanId,
      installmentSchedule: current.installmentSchedule || [],
    })

    setStudentForm((current) => {
      if (current.courseId && current.courseId !== nextCourseId) {
        setStudentCourseDrafts((drafts) => ({ ...drafts, [current.courseId]: draftFromForm(current) }))
      }
      const savedDraft = studentCourseDrafts[nextCourseId]
      if (savedDraft) {
        return { ...current, ...savedDraft, batchSelectionKey: '' }
      }
      return {
        ...current,
        courseId: nextCourse?.id || nextCourseId,
        courseName: nextCourse?.name || '',
        courseAmount: nextCourse?.amount || '',
        studentDiscountAmount: '',
         discountType: 'FIXED',
         discountValue: '',
         discountAmount: '0',
         finalCourseAmount: nextCourse?.amount || '',
        batchGroupId: '',
        batchId: '',
        batchName: '',
        batchTiming: '',
        batchSelectionKey: '',
        classSchedule: '',
        courseStartDate: '',
        courseEndDate: '',
        courseMode: getAllowedCourseModes(nextCourse?.mode)[0] ? (getAllowedCourseModes(nextCourse.mode)[0] === 'ONLINE' ? 'Online' : 'Offline') : '',
        facultyId: '',
        facultyName: '',
        facultyEmail: '',
        facultyPhone: '',
        paymentPlans: nextPaymentPlans,
        paymentPlan: '',
        paymentPlanId: '',
      }
    })
    setStudentSelectedCourseIds((current) => current.includes(nextCourseId) ? current : [...current, nextCourseId])
    setStudentFirstCourseId((current) => current || nextCourseId)
    setStudentArrangementType((current) => current === 'SINGLE' ? (studentSelectedCourseIds.length + 1 >= 2 ? '' : 'SINGLE') : current)
    setStudentCourseSearch(String(nextCourse?.name || nextCourseId).trim())
  }

  const handleStudentCourseSearchChange = (value) => {
    const nextValue = String(value || '')
    setStudentCourseSearch(nextValue)
  }

  function renderStudentCourseSearchField() {
    return (
    <Field
      label="Select Course"
      className="student-course-step-course"
      required
      error={
        shouldShowStudentError('courseId')
          ? studentFormValidationErrors.courseId
          : ''
      }
    >
      <div style={{ position: 'relative' }}>
        <input
          type="search"
          value={studentCourseSearch}
          onChange={(e) => handleStudentCourseSearchChange(e.target.value)}
          onFocus={() => setStudentCourseSearchFocused(true)}
          onBlur={() => {
            window.setTimeout(() => {
              setStudentCourseSearchFocused(false)
              setStudentFormTouched((c) => ({ ...c, courseId: true }))
            }, 120)
          }}
          placeholder={studentCourseOptions.length ? 'Search by course ID or name' : 'No courses available'}
          disabled={studentFormMode === 'view' || !studentCourseOptions.length}
          autoComplete="off"
        />
        {studentCourseSearchResults.length ? (
          <div
            role="listbox"
            style={{
              position: 'absolute', zIndex: 20, top: 'calc(100% + 6px)', left: 0, right: 0,
              maxHeight: 220, overflowY: 'auto', background: '#fff', border: '1px solid #dbe5f2',
              borderRadius: 12, boxShadow: '0 12px 28px rgba(15, 35, 70, 0.14)', padding: 6,
            }}
          >
            {studentCourseSearchResults.map((course) => (
              <button
                key={course.id}
                type="button"
                role="option"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleStudentCourseChange(course.id)}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'flex-start', width: '100%',
                  border: 0, borderRadius: 8, background: 'transparent', padding: '9px 10px',
                  cursor: 'pointer', textAlign: 'left',
                }}
              >
                <strong>{course.name}</strong>
                <small>{course.courseCode || course.id}</small>
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {studentSelectedCourseIds.length > 0 && studentForm.courseId ? (
        <small className="student-course-selection-help">Choose another course from search to add it. Each selected course has its own schedule, batch, mode, dates and amount.</small>
      ) : null}
    </Field>
    )
  }

  const handleStudentBatchChange = (batchId) => {
    const nextBatchId = String(batchId || '').trim()
    const nextBatch = selectedStudentCourseBatchOptions.find((batch) => {
      return String(batch.selectionKey || '').trim() === nextBatchId || String(batch.batchId || '').trim() === nextBatchId
    }) || null

    setStudentForm((current) => ({
      ...current,
      batchSelectionKey: nextBatch?.selectionKey || nextBatchId || '',
      batchGroupId: nextBatch?.batchGroupId || '',
      batchId: nextBatch?.batchId || '',
      batchName: nextBatch?.batchName || '',
      batchTiming: nextBatch?.batchTiming || '',
      classSchedule: nextBatch?.weekType === 'WEEKEND' ? 'Weekend' : nextBatch?.weekType === 'WEEKDAY' ? 'Weekday' : current.classSchedule,
      courseMode: nextBatch?.mode === 'ONLINE' ? 'Online' : nextBatch?.mode === 'OFFLINE' ? 'Offline' : current.courseMode,
      courseStartDate: nextBatch?.courseStartDate || current.courseStartDate,
      courseEndDate: nextBatch?.courseEndDate || current.courseEndDate,
      facultyId: nextBatch?.facultyId || '',
      facultyName: nextBatch?.facultyName || '',
      facultyEmail: nextBatch?.facultyEmail || '',
      facultyPhone: nextBatch?.facultyPhone || '',
    }))
  }

  useEffect(() => {
    void reloadBranchStudents()
  }, [reloadBranchStudents])

  useEffect(() => {
    const handleBranchStudentsChanged = () => {
      void reloadBranchStudents()
    }

    window.addEventListener('cispro:branch-students-changed', handleBranchStudentsChanged)
    window.addEventListener('cispro:students-changed', handleBranchStudentsChanged)

    return () => {
      window.removeEventListener('cispro:branch-students-changed', handleBranchStudentsChanged)
      window.removeEventListener('cispro:students-changed', handleBranchStudentsChanged)
    }
  }, [reloadBranchStudents])

  useEffect(() => {
    if (!isStudentFormOpen || studentFormMode === 'add') return
    const currentId = String(studentForm.recordId || studentForm.studentId || '').trim().toLowerCase()
    if (!currentId) return
    const updatedStudent = branchStudents.find((student) => [student.id, student.studentId].some((value) => String(value || '').trim().toLowerCase() === currentId))
    if (!updatedStudent) return
    setStudentForm((current) => ({
      ...current,
      courseStartDate: updatedStudent.courseStartDate || current.courseStartDate,
      courseEndDate: updatedStudent.courseEndDate || current.courseEndDate,
    }))
  }, [branchStudents, isStudentFormOpen, studentForm.recordId, studentForm.studentId, studentFormMode])

  // Load country options for student form
  useEffect(() => {
    let cancelled = false
    getCountries().then((items) => {
      if (cancelled) return
      const sorted = Array.isArray(items)
        ? [...items].sort((a, b) => String(a?.name || '').localeCompare(String(b?.name || '')))
        : []
      setStuCountryOptions(sorted)
    }).catch(() => { if (!cancelled) setStuCountryOptions([]) })
    return () => { cancelled = true }
  }, [])

  // Load state options when country changes
  useEffect(() => {
    if (!studentForm.countryCode) { setStuStateOptions([]); setStuCityOptions([]); return }
    let cancelled = false
    getStatesOfCountry(studentForm.countryCode).then((items) => {
      if (cancelled) return
      const sorted = Array.isArray(items)
        ? [...items].sort((a, b) => String(a?.name || '').localeCompare(String(b?.name || '')))
        : []
      setStuStateOptions(sorted)
    }).catch(() => { if (!cancelled) setStuStateOptions([]) })
    return () => { cancelled = true }
  }, [studentForm.countryCode])

  // Load city options when state changes
  useEffect(() => {
    if (!studentForm.countryCode || !studentForm.stateCode) { setStuCityOptions([]); return }
    let cancelled = false
    getCitiesOfState(studentForm.countryCode, studentForm.stateCode).then((items) => {
      if (cancelled) return
      const sorted = Array.isArray(items)
        ? [...items].sort((a, b) => String(a?.name || '').localeCompare(String(b?.name || '')))
        : []
      setStuCityOptions(sorted)
    }).catch(() => { if (!cancelled) setStuCityOptions([]) })
    return () => { cancelled = true }
  }, [studentForm.countryCode, studentForm.stateCode])

  // Body scroll lock for student form
  useEffect(() => {
    if (!isStudentFormOpen) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape' && !isStudentSaving) setIsStudentFormOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [isStudentFormOpen, isStudentSaving])

  // Keep the complete student form visible when switching steps or showing the
  // saving/error state instead of preserving a partially scrolled position.
  useEffect(() => {
    if (!isStudentFormOpen) return undefined
    const frame = window.requestAnimationFrame(() => {
      studentFormModalRef.current?.scrollTo({ top: 0, behavior: 'auto' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [isStudentFormOpen, studentFormStep, isStudentSaving, studentFormError])

  // Keep today's date available when opening a new student form.
  useEffect(() => {
    if (
      !isStudentFormOpen ||
      studentFormMode !== 'add' ||
      studentForm.courseStartDate
    ) {
      return
    }

    setStudentForm((current) =>
      current.courseStartDate
        ? current
        : { ...current, courseStartDate: getTodayValue() },
    )
  }, [isStudentFormOpen, studentFormMode, studentForm.courseStartDate])

  // Completed Student Excel imports are historical/report records. They must
  // remain available to the Completed Students page, but must not participate
  // in operational views such as Payments, Students, batches, or dashboard
  // totals.
  const operationalBranchStudents = useMemo(
    () => branchStudents.filter((student) => !isUploadedCompletedStudentReportRecord(student)),
    [branchStudents],
  )

  const branchPaymentRows = useMemo(
  () => operationalBranchStudents.flatMap((stu) => getBranchStudentCourseRows(stu)),
  [operationalBranchStudents],
)

const discontinuedBranchPaymentRows = useMemo(() => {
  const isDiscontinued = (student = {}) => {
    const lifecycleStatuses = [
      student.status,
      student.currentStatus,
      student.studentStatus,
      student.recordStatus,
      student.lifecycleStatus,
      student.studentLifecycleStatus,
      student.discontinuationStatus,
      ...(Array.isArray(student.courseEnrollments)
        ? student.courseEnrollments.flatMap((enrollment) => [enrollment?.status, enrollment?.recordStatus, enrollment?.studentStatus, enrollment?.courseCompletionStatus])
        : []),
    ].map((value) => String(value || '').trim().toUpperCase().replace(/[\s-]+/g, '_'))
    return Boolean(student.isDiscontinued)
      || lifecycleStatuses.some((status) => ['DISCONTINUED', 'APPROVED'].includes(status))
  }
  const requestStudentKeys = new Set(approvedDiscontinuationRequests.flatMap((requestItem) => [
    requestItem?.branchStudentId,
    requestItem?.student?.id,
    requestItem?.student?.studentId,
    requestItem?.student?.studentCode,
  ]).map((value) => String(value || '').trim().toLowerCase()).filter(Boolean))
  const rows = branchPaymentRows.filter(({ student }) => {
    const keys = [student?.id, student?._id, student?.studentId, student?.studentCode]
      .map((value) => String(value || '').trim().toLowerCase()).filter(Boolean)
    return isDiscontinued(student) || keys.some((key) => requestStudentKeys.has(key))
  })
  const includedStudentKeys = new Set(rows.flatMap(({ student }) => [
    student?.id, student?._id, student?.studentId, student?.studentCode,
  ]).map((value) => String(value || '').trim().toLowerCase()).filter(Boolean))
  approvedDiscontinuationRequests.forEach((requestItem) => {
    const student = requestItem?.student
    if (!student || typeof student !== 'object') return
    const keys = [requestItem?.branchStudentId, student.id, student._id, student.studentId, student.studentCode]
      .map((value) => String(value || '').trim().toLowerCase()).filter(Boolean)
    if (keys.some((key) => includedStudentKeys.has(key))) return
    const discontinuedStudent = { ...student, isDiscontinued: true, status: 'DISCONTINUED' }
    const studentRows = getBranchStudentCourseRows(discontinuedStudent)
    rows.push(...studentRows)
    keys.forEach((key) => includedStudentKeys.add(key))
  })
  return rows
}, [approvedDiscontinuationRequests, branchPaymentRows])

  const allPaymentHistoryRecords = useMemo(() => {
    const records = new Map()
    const importedStudentKeys = new Set(
      branchStudents
        .filter((student) => isUploadedCompletedStudentReportRecord(student))
        .flatMap((student) => [student.studentId, student.id, student._id, student.recordId])
        .map((value) => String(value || '').trim().toLowerCase())
        .filter(Boolean),
    )
    const addRecord = (record = {}) => {
      const recordStudentKey = String(record.studentId || record.studentRecordId || record.branchStudentId || '').trim().toLowerCase()
      if (recordStudentKey && importedStudentKeys.has(recordStudentKey)) return
      const id = String(
        record.id ||
        record.receiptNumber ||
        `${record.studentId || 'payment'}-${record.dateRaw || record.date || ''}-${record.amount || 0}-${record.mode || 'mode'}`,
      ).trim()
      const normalizedRecord = {
        ...record,
        id,
        studentId: String(record.studentId || '-').trim(),
        studentName: String(record.studentName || '-').trim(),
        course: String(record.course || '-').trim(),
        amount: Number(record.amount || 0),
        mode: formatBranchPaymentMode(record),
        paymentMode: formatBranchPaymentMode(record),
        dateRaw: getBranchLedgerEntryDateRaw(record, ''),
        date: formatBranchPaymentDate(
          record.dateRaw || record.paymentDateRaw || record.paymentDate || record.createdAt || record.date || '',
        ),
        receiptNumber: getBranchPaymentReceiptNumber(record),
        payAgainst: getBranchPaymentHistoryDisplayText(
          record.payAgainst,
          record.description,
          record.referenceType,
        ) || '-',
      }

      const key = getBranchPaymentHistoryCanonicalKey(normalizedRecord)

      const existingRecord = records.get(key)
      if (
        !existingRecord ||
        getBranchPaymentModePriority(normalizedRecord) >= getBranchPaymentModePriority(existingRecord)
      ) {
        records.set(key, normalizedRecord)
      }
    }

    storedPaymentHistoryRecords.forEach((entry) => {
      addRecord({
        ...entry,
        studentId: entry.studentId,
        studentName: entry.studentName,
        course: entry.course,
        amount: entry.amount,
        payAgainst: entry.payAgainst,
      })
    })

    operationalBranchStudents.forEach((stu) => {
      // Stored payment history is authoritative. The installment schedule is
      // only a fallback for students without recorded payment transactions;
      // otherwise a due/updated schedule row can appear as a fake payment.
      const installments = Array.isArray(stu.installmentSchedule) ? stu.installmentSchedule : []

      installments.forEach((inst, index) => {
        const paidAmount = Number(inst.paidAmount ?? inst.amountPaid ?? 0)
        if (paidAmount <= 0) return

        const installmentNumber = Number(inst.installmentNumber || inst.number || index + 1)
        const courseName = String(stu.courseName || stu.courseInterested || stu.course?.name || '').trim().toLowerCase()
        const hasStoredInstallmentRecord = Array.from(records.values()).some((record) => (
          String(record.studentId || '').trim().toLowerCase() === String(stu.studentId || '').trim().toLowerCase() &&
          Number(getBranchPaymentHistoryInstallmentNumber(record) || 0) === installmentNumber &&
          (!courseName || String(record.course || '').trim().toLowerCase() === courseName)
        ))
        if (hasStoredInstallmentRecord) return

        const paymentDateRaw =
          inst.paymentDate ?? inst.paidDate ?? inst.datePaid ?? inst.paidOn ??
          inst.updatedAt ?? inst.paidAt ?? null

        addRecord({
          id: `${stu.studentId || stu.id || 'stu'}-${index}`,
          studentId: stu.studentId || '-',
          studentName: stu.studentName || '-',
          course: stu.courseName || stu.courseInterested || stu.course?.name || '-',
          amount: paidAmount,
          paymentMode:
            inst.paymentMode ||
            inst.mode ||
            inst.paymentMethod ||
            inst.method ||
            inst.transactionMode ||
            inst.modeOfPayment ||
            stu.paymentMode ||
            'Installment',
          mode:
            inst.paymentMode ||
            inst.mode ||
            inst.paymentMethod ||
            inst.method ||
            inst.transactionMode ||
            inst.modeOfPayment ||
            stu.paymentMode ||
            'Installment',
          dateRaw: paymentDateRaw,
          receiptNumber: inst.receiptNumber || inst.receiptNo || inst.receipt || '',
          installmentNumber: inst.installmentNumber || inst.number || index + 1,
          payAgainst: inst.payAgainst || `Installment ${inst.installmentNumber || inst.number || index + 1}`,
        })
      })
    })

    const studentById = new Map(operationalBranchStudents.flatMap((student) => [
      [String(student.studentId || '').trim().toLowerCase(), student],
      [String(student.id || '').trim().toLowerCase(), student],
    ].filter(([key]) => key)))
    return Array.from(records.values())
      .flatMap((record) => expandBranchPaymentRecordByCourse(
        record,
        studentById.get(String(record.studentId || '').trim().toLowerCase()) || {},
      ))
      .sort((a, b) => new Date(b.dateRaw || 0) - new Date(a.dateRaw || 0))
  }, [branchStudents, operationalBranchStudents, storedPaymentHistoryRecords])

  const dashboardFilterOptions = useMemo(() => {
    const coursesById = new Map()
    const addCourse = (course = {}, fallbackId = '', fallbackLabel = '') => {
      const id = String(course.id || course.courseId || fallbackId || '').trim()
      const label = String(course.name || course.courseName || fallbackLabel || id).trim()
      if (id && label && !coursesById.has(id)) coursesById.set(id, { id, label })
    }

    branchCourseCards.forEach((course) => addCourse(course))
    operationalBranchStudents.forEach((student) => addCourse(student, student.courseName || student.courseInterested, student.courseName || student.courseInterested))

    const batchesById = new Map()
    const addBatch = (batch = {}, fallback = {}) => {
      const id = String(batch.batchId || batch.id || fallback.batchId || fallback.batchName || '').trim()
      const label = String(batch.batchName || batch.batch || fallback.batchName || id).trim()
      if (id && label && !batchesById.has(id)) {
        batchesById.set(id, {
          id,
          label,
          courseId: String(batch.courseId || fallback.courseId || '').trim(),
          courseName: String(batch.courseName || fallback.courseName || '').trim(),
        })
      }
    }

    branchBatchGroups.forEach((group) => {
      const groupCourseId = String(group?.courseId || group?.branchCourseId || group?.course?.id || '').trim()
      const batches = Array.isArray(group?.batches) ? group.batches : []
      const groupCourseName = String(group?.courseName || group?.course?.name || '').trim()
      batches.forEach((batch) => addBatch(batch, { courseId: groupCourseId, courseName: groupCourseName }))
      if (!batches.length) addBatch(group, { courseId: groupCourseId, courseName: groupCourseName })
    })
    if (!branchBatchGroups.length) {
      operationalBranchStudents.forEach((student) => addBatch(student, {
        courseId: student.courseId || student.courseName || student.courseInterested,
        batchId: student.batchId || student.batchName || student.batch,
        batchName: student.batchName || student.batch,
      }))
    }

    const selectedCourseId = String(dashboardCourseDraft || '').trim()
    const selectedCourse = coursesById.get(selectedCourseId)
    const selectedCourseName = String(selectedCourse?.label || '').trim().toLowerCase()
    const selectedCourseIds = new Set(
      [...coursesById.values()]
        .filter((course) => String(course.label || '').trim().toLowerCase() === selectedCourseName)
        .map((course) => course.id),
    )
    const uniqueCoursesByName = new Map()
    coursesById.forEach((course) => {
      const nameKey = String(course.label || '').trim().toLowerCase()
      if (nameKey && !uniqueCoursesByName.has(nameKey)) uniqueCoursesByName.set(nameKey, course)
    })
    const uniqueBatchesByName = new Map()
    const batches = [...batchesById.values()]
      .filter((batch) => (
        selectedCourseId === 'all' ||
        (!batch.courseId && !batch.courseName) ||
        selectedCourseIds.has(batch.courseId) ||
        String(batch.courseName || '').trim().toLowerCase() === selectedCourseName ||
        String(batch.courseId || '').trim().toLowerCase() === selectedCourseName
      ))
      .filter((batch) => {
        const batchKey = String(batch.label || '').trim().toLowerCase()
        if (!batchKey || uniqueBatchesByName.has(batchKey)) return false
        uniqueBatchesByName.set(batchKey, batch)
        return true
      })
      .sort((left, right) => left.label.localeCompare(right.label))

    return {
      courses: [...uniqueCoursesByName.values()].sort((left, right) => left.label.localeCompare(right.label)),
      batches,
    }
  }, [branchBatchGroups, branchCourseCards, dashboardCourseDraft, operationalBranchStudents])

  const dashboardData = useMemo(() => {
    const selectedDate = dashboardDateTo || dashboardDateFrom || ''
    const today = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date()
    today.setHours(0, 0, 0, 0)
    const todayValue = getDashboardDateValue(today)
    const weekEnd = new Date(today)
    weekEnd.setDate(weekEnd.getDate() + (7 - ((today.getDay() + 6) % 7) - 1))
    const from = dashboardDateFrom || ''
    const to = dashboardDateTo || dashboardDateFrom || ''
    const normalizeFilterValue = (value) => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '')
    const matchesFilterValue = (values, selectedValue, selectedLabel = '') => {
      if (selectedValue === 'all') return true
      const selectedValues = [selectedValue, selectedLabel].map(normalizeFilterValue).filter(Boolean)
      return values.some((value) => selectedValues.includes(normalizeFilterValue(value)))
    }
    const inSelectedDateRange = (value) => {
      const dateValue = getDashboardDateValue(value)
      return (!from || (dateValue && dateValue >= from)) && (!to || (dateValue && dateValue <= to))
    }
    const selectedCourseOption = dashboardFilterOptions.courses.find((option) => option.id === dashboardCourseFilter)
    const selectedBatchOption = dashboardFilterOptions.batches.find((option) => option.id === dashboardBatchFilter)
    const matchesBaseStudentFilters = (student) => {
      const courseValues = [student.courseId, student.courseName, student.courseInterested, student.course, student.course?.id, student.course?.name]
      const batchValues = [student.batchId, student.batchName, student.batch, student.batchSelectionKey, student.batch?.id, student.batch?.name]
      const status = String(student.status || '').trim().toLowerCase()
      const studentKeys = [student.id, student._id, student.recordId, student.studentId, student.studentCode].map((value) => String(value || '').trim()).filter(Boolean)
      const isDiscontinuedStudent = studentKeys.some((key) => discontinuedFinancialSummary.studentIds.has(key))
      const isCompletedCourse = isCompletedCourseForAdmissionsCount(student)
      // A completed course may be returned by the backend with an `inactive`
      // student status. It is still an admission and must remain in the
      // admission month count. Only terminal removal/rejection states are
      // excluded here.
      const isCountableStudent = (isCompletedCourse || !['deleted', 'rejected', 'withdrawn'].includes(status)) && !isDiscontinuedStudent
      return matchesFilterValue(courseValues, dashboardCourseFilter, selectedCourseOption?.label) &&
        matchesFilterValue(batchValues, dashboardBatchFilter, selectedBatchOption?.label) &&
        isCountableStudent
    }
    const studentAdmissionDate = (student) => (
      isUploadedCompletedStudentReportRecord(student)
        ? (student.updatedAt || student.createdAt || student.admissionDate || student.courseStartDate)
        : (student.admissionDate || student.courseStartDate || student.createdAt)
    )
    const matchesStudentFilters = (student) => matchesBaseStudentFilters(student) && inSelectedDateRange(studentAdmissionDate(student))

    const students = operationalBranchStudents.filter(matchesStudentFilters)
    const studentIds = new Set(students.flatMap((student) => [student.id, student.studentId].map((id) => String(id || '').trim()).filter(Boolean)))
    const currentBranchIds = new Set(
      [branchStudentScope.id, branchStudentScope.branchId, branchStudentScope.branchCode]
        .map((id) => String(id || '').trim())
        .filter(Boolean),
    )
    const payments = allPaymentHistoryRecords.filter((payment) => {
      const paymentStudentId = String(payment.studentId || '').trim()
      const paymentBranchId = String(
        payment.branchId || payment.branch_id || payment.centerId || payment.center_id || '',
      ).trim()
      const belongsToCurrentBranch = !paymentBranchId || currentBranchIds.has(paymentBranchId)
      return isSuccessfulDashboardPayment(payment) &&
        belongsToCurrentBranch &&
        studentIds.has(paymentStudentId) &&
        inSelectedDateRange(payment.dateRaw || payment.paymentDate)
    })

    const rows = students.map((student) => {
      const installments = getDashboardInstallments(student)
      const totalFee = Number(student.finalFee ?? student.courseAmount ?? student.totalAmount ?? student.afterDiscount ?? 0)
      const paidFromInstallments = installments.reduce((sum, installment) => sum + Number(installment.paidAmount ?? installment.amountPaid ?? 0), 0)
      const paidAmount = installments.length ? paidFromInstallments : Number(student.paidAmount ?? student.totalPaid ?? student.amountPaid ?? 0)
      return { student, installments, totalFee, paidAmount, outstanding: Math.max(totalFee - paidAmount, 0) }
    })
    const dueItems = rows.flatMap(({ student, installments }) => installments.map((installment) => ({
      ...installment,
      student,
      amount: Number(installment.amount ?? installment.installmentAmount ?? 0),
      paidAmount: Number(installment.paidAmount ?? installment.amountPaid ?? 0),
      dueDate: installment.dueDate || installment.date || '',
    }))).filter((item) => item.amount > item.paidAmount && item.dueDate)
    const dueToday = dueItems.filter((item) => getDashboardDateValue(item.dueDate) === todayValue)
    const dueThisWeek = dueItems.filter((item) => {
      const value = getDashboardDateValue(item.dueDate)
      return value >= todayValue && value <= getDashboardDateValue(weekEnd)
    })
    const dueSoon = dueThisWeek.filter((item) => getDashboardDateValue(item.dueDate) > todayValue)
    const overdue = dueItems.filter((item) => getDashboardDateValue(item.dueDate) < todayValue)
    const currentMonthStudents = students.filter((student) => !isUploadedCompletedStudentReportRecord(student)).length
    const totalFee = rows.reduce((sum, row) => sum + row.totalFee, 0)
    const totalCollected = rows.reduce((sum, row) => sum + row.paidAmount, 0)
    const startOfWeek = (date) => {
      const start = new Date(date)
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
      return start
    }
    const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1)
    const addDays = (date, days) => {
      const next = new Date(date)
      next.setDate(next.getDate() + days)
      return next
    }
    const periodMatchesPayment = (payment, start, end) => {
      const paymentDate = getDashboardDateValue(payment.dateRaw || payment.paymentDate)
      return paymentDate >= getDashboardDateValue(start) && paymentDate <= getDashboardDateValue(end)
    }
    let periods = []

    if (dashboardTrendMode === 'weekly') {
      const currentWeekStart = startOfWeek(today)
      periods = Array.from({ length: 4 }, (_, index) => {
        const start = addDays(currentWeekStart, -(3 - index) * 7)
        const end = addDays(start, 6)
        return { start, end, label: `Week ${index + 1}` }
      })
    } else if (dashboardTrendMode === 'monthly') {
      const currentMonth = startOfMonth(today)
      periods = Array.from({ length: 6 }, (_, index) => {
        const start = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - (5 - index), 1)
        const end = new Date(start.getFullYear(), start.getMonth() + 1, 0)
        return { start, end, label: start.toLocaleDateString('en-IN', { month: 'short' }) }
      })
    } else {
      periods = Array.from({ length: 7 }, (_, index) => {
        const date = addDays(today, -(6 - index))
        return { start: date, end: date, label: date.toLocaleDateString('en-IN', { weekday: 'short' }) }
      })
    }

    const trend = periods.map(({ start, end, label }) => ({
      label,
      value: payments
        .filter((payment) => periodMatchesPayment(payment, start, end))
        .reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
    }))
    const trendMax = Math.max(...trend.map((item) => item.value), 0)

    return {
      students,
      currentMonthStudents,
      payments,
      rows,
      totalFee: totalFee + discontinuedFinancialSummary.totalPaid,
      totalCollected: totalCollected + discontinuedFinancialSummary.totalPaid,
      outstanding: Math.max(totalFee - totalCollected, 0),
      collectionPercentage: totalFee + discontinuedFinancialSummary.totalPaid ? Math.min(100, ((totalCollected + discontinuedFinancialSummary.totalPaid) / (totalFee + discontinuedFinancialSummary.totalPaid)) * 100) : 0,
      dueToday,
      dueThisWeek,
      dueSoon,
      overdue,
      trend,
      trendMax,
      statusValues: [totalCollected, Math.max(totalFee - totalCollected - overdue.reduce((sum, item) => sum + Math.max(item.amount - item.paidAmount, 0), 0), 0), overdue.reduce((sum, item) => sum + Math.max(item.amount - item.paidAmount, 0), 0)],
    }
  }, [allPaymentHistoryRecords, branchStudentScope, dashboardBatchFilter, dashboardCourseFilter, dashboardDateFrom, dashboardDateTo, dashboardFilterOptions, dashboardTrendMode, discontinuedFinancialSummary, operationalBranchStudents])

  const trendingCourses = useMemo(() => {
    const courseMap = new Map()
    dashboardData.students.forEach((student) => {
      const status = String(student.status || student.currentStatus || '').trim().toLowerCase()
      if (['inactive', 'deleted', 'cancelled', 'canceled', 'discontinued', 'rejected', 'withdrawn'].includes(status)) return
      const courseName = String(student.courseName || student.courseInterested || student.course?.name || '').trim()
      if (!courseName) return
      const courseId = String(student.courseId || student.course?.id || courseName).trim()
      const key = courseId.toLowerCase()
      const current = courseMap.get(key) || { courseId, courseName, totalStudents: 0, totalAdmissions: 0 }
      current.totalStudents += 1
      if (student.admissionDate || student.createdAt) current.totalAdmissions += 1
      courseMap.set(key, current)
    })
    return Array.from(courseMap.values())
      .sort((left, right) => right.totalStudents - left.totalStudents || right.totalAdmissions - left.totalAdmissions || left.courseName.localeCompare(right.courseName))
      .slice(0, 3)
      .map((course, index) => ({ ...course, rank: index + 1 }))
  }, [dashboardData.students])

  const paymentModeFilterOptions = useMemo(() => {
    const presetModes = ['Cash', 'UPI', 'Card', 'Bank', 'Cheque', 'Other']
    const uniqueModes = new Set(presetModes)

    allPaymentHistoryRecords.forEach((record) => {
      const mode = formatBranchPaymentMode(record)
      if (mode && mode !== '-' && !/^installment(s)?$/i.test(mode)) {
        uniqueModes.add(mode)
      }
    })

    return ['all', ...Array.from(uniqueModes)]
  }, [allPaymentHistoryRecords])

  const currentMonthAdmissions = dashboardData.currentMonthStudents
  const admissionsSummaryLabel = dashboardDatePreset === 'TODAY'
    ? "Today's Admissions"
    : dashboardDatePreset === 'THIS_WEEK'
      ? 'This Week Admissions'
      : dashboardDatePreset === 'CUSTOM'
        ? 'Admissions in Range'
        : 'This Month Admissions'
  const batchAvailability = useMemo(() => {
    const records = []
    const normalizeFilterValue = (value) => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '')
    const selectedCourse = dashboardFilterOptions.courses.find((course) => course.id === dashboardCourseFilter)
    const selectedBatch = dashboardFilterOptions.batches.find((batch) => batch.id === dashboardBatchFilter)
    const referenceDate = dashboardDateTo ? new Date(`${dashboardDateTo}T00:00:00`) : dashboardDateFrom ? new Date(`${dashboardDateFrom}T00:00:00`) : new Date()
    branchBatchGroups.forEach((group) => {
      const batches = Array.isArray(group?.batches) && group.batches.length ? group.batches : [group]
      batches.forEach((batch, index) => {
        const endDate = batch?.courseEndDate || group?.courseEndDate || ''
        if (!endDate) return
        const courseValues = [batch?.courseId, group?.courseId, batch?.courseName, group?.courseName]
        const batchValues = [batch?.batchId, batch?.id, batch?.batchName, group?.batchId, group?.batchName]
        if (dashboardCourseFilter !== 'all' && !courseValues.some((value) => [dashboardCourseFilter, selectedCourse?.label].map(normalizeFilterValue).includes(normalizeFilterValue(value)))) return
        if (dashboardBatchFilter !== 'all' && !batchValues.some((value) => [dashboardBatchFilter, selectedBatch?.label].map(normalizeFilterValue).includes(normalizeFilterValue(value)))) return
        const availability = getBatchAvailability(endDate, referenceDate)
        records.push({
          ...availability,
          batchId: batch?.batchId || batch?.id || group?.batchId || `batch-${index}`,
          batchName: batch?.batchName || group?.batchName || '',
          courseName: batch?.courseName || group?.courseName || '',
          courseEndDate: endDate,
        })
      })
    })
    return records
  }, [branchBatchGroups, dashboardBatchFilter, dashboardCourseFilter, dashboardDateFrom, dashboardDateTo, dashboardFilterOptions])
  const availableBatchRecords = batchAvailability.filter((batch) => batch.remainingDays >= 0 && batch.remainingDays <= 4)
  const nextMonthExpectedAdmissions = currentMonthAdmissions + 10
  const nextMonthTargetAdmissions = 30
  const averageStudentValue = currentMonthAdmissions > 0
    ? dashboardData.totalFee / currentMonthAdmissions
    : 0
  const nextMonthExpectedValue = Math.max(
    nextMonthExpectedAdmissions * averageStudentValue - discontinuedFinancialSummary.totalNotCollectible,
    0,
  )
  const nextMonthTargetValue = nextMonthTargetAdmissions * averageStudentValue
  const nextMonthLabel = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
    .toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

  const filteredPaymentHistoryRecords = useMemo(() => {
    const q = appliedPaymentHistorySearch.trim().toLowerCase()
    const todayStr = getTodayValue()
    const now = new Date()

    return allPaymentHistoryRecords.filter((record) => {
      const matchesSearch =
        !q ||
        String(record.studentId).toLowerCase().includes(q) ||
        String(record.studentName).toLowerCase().includes(q) ||
        String(record.course).toLowerCase().includes(q)

      const matchesDate =
        !paymentHistoryDate ||
        (record.dateRaw && new Date(record.dateRaw).toISOString().slice(0, 10) === paymentHistoryDate)

      const modeValue = formatBranchPaymentMode(record).toLowerCase()
      const matchesMode =
        paymentModeFilter === 'all' ||
        modeValue === paymentModeFilter.toLowerCase()

      let matchesQuickFilter = true
      if (paymentHistoryFilter === 'today') {
        matchesQuickFilter = Boolean(record.dateRaw) &&
          new Date(record.dateRaw).toISOString().slice(0, 10) === todayStr
      } else if (paymentHistoryFilter === 'week') {
        if (!record.dateRaw) {
          matchesQuickFilter = false
        } else {
          const diffDays = (now - new Date(record.dateRaw)) / (1000 * 60 * 60 * 24)
          matchesQuickFilter = diffDays >= 0 && diffDays <= 7
        }
      }

      return matchesSearch && matchesDate && matchesMode && matchesQuickFilter
    })
  }, [allPaymentHistoryRecords, appliedPaymentHistorySearch, paymentHistoryDate, paymentHistoryFilter, paymentModeFilter])

  const groupedPaymentHistoryRecords = useMemo(() => {
    const grouped = new Map()
    filteredPaymentHistoryRecords.forEach((record) => {
      const baseId = String(record.id || '').split('::')[0]
      const key = `${baseId}::${record.studentId}::${record.dateRaw || record.date || ''}`
      const existing = grouped.get(key)
      const courseAmount = Number(record.amount || 0)
      const courseName = String(record.course || '-').trim() || '-'
      if (!existing) {
        grouped.set(key, {
          ...record,
          id: key,
          amount: courseAmount,
          course: courseName,
          courseBreakdown: [{ course: courseName, amount: courseAmount }],
        })
        return
      }

      const existingCourse = existing.courseBreakdown.find((item) => item.course.toLowerCase() === courseName.toLowerCase())
      if (existingCourse) existingCourse.amount += courseAmount
      else existing.courseBreakdown.push({ course: courseName, amount: courseAmount })
      existing.amount += courseAmount
      existing.course = existing.courseBreakdown.map((item) => item.course).join(', ')
    })
    return Array.from(grouped.values())
  }, [filteredPaymentHistoryRecords])

const branchPaymentStats = useMemo(() => branchPaymentRows.reduce(
  (acc, row) => {
    acc.totalCollected += row.summary.paidAmount
    acc.totalPending += row.summary.pendingAmount
    if (row.summary.paymentStatus === 'Overdue') acc.overdueCount += 1
    if (
      row.summary.paymentStatus === 'Completed' ||
      row.summary.paymentStatus === 'Paid'
    ) {
      acc.paidCount += 1
    }
    return acc
  },
  { totalCollected: 0, totalPending: 0, overdueCount: 0, paidCount: 0 },
), [branchPaymentRows])

const todaysPaymentAmount = useMemo(() => {
  const todayStr = getTodayValue()

  return allPaymentHistoryRecords.reduce((total, record) => {
    if (getLocalDateValue(record.dateRaw) !== todayStr) {
      return total
    }

    return total + Number(record.amount || 0)
  }, 0)
}, [allPaymentHistoryRecords])

const filteredBranchPaymentRows = useMemo(() => {
  const q = paymentSearchTerm.trim().toLowerCase()
  const weekStartDate = new Date()
  weekStartDate.setHours(0, 0, 0, 0)
  weekStartDate.setDate(weekStartDate.getDate() - ((weekStartDate.getDay() + 6) % 7))
  const weekStartStr = getDashboardDateValue(weekStartDate)
  const weekEndDate = new Date(weekStartDate)
  weekEndDate.setDate(weekEndDate.getDate() + 7)
  const weekEndStr = getDashboardDateValue(weekEndDate)

  const rowsToFilter = paymentStatusFilter === 'discontinued' ? discontinuedBranchPaymentRows : branchPaymentRows
  return rowsToFilter.filter(({ student, summary }) => {
    const matchesSearch =
      !q ||
      String(student.studentId || '').toLowerCase().includes(q) ||
      String(student.studentName || '').toLowerCase().includes(q) ||
      String(student.courseName || '').toLowerCase().includes(q)

    const matchesStatus =
      paymentStatusFilter === 'all' ||
      paymentStatusFilter === 'discontinued' ||
      summary.paymentStatus.toLowerCase().replace(/\s+/g, '-') === paymentStatusFilter ||
      (paymentStatusFilter === 'paid' && summary.paymentStatus === 'Completed')

    const installments = getDashboardInstallments(student)

    const paidThisWeek = installments.some((inst) => {
      const paidAmount = Number(inst.paidAmount ?? inst.amountPaid ?? 0)
      if (paidAmount <= 0) return false

      const paymentDateRaw =
        inst.paymentDate ?? inst.paidDate ?? inst.datePaid ?? inst.paidOn ??
        inst.updatedAt ?? inst.paidAt ?? null

      if (!paymentDateRaw) return false

      const paymentDateStr = getDashboardDateValue(paymentDateRaw)
      return paymentDateStr >= weekStartStr && paymentDateStr < weekEndStr
    })

    return matchesSearch && matchesStatus && (paymentStatusFilter === 'discontinued' || paidThisWeek)
  })
}, [branchPaymentRows, discontinuedBranchPaymentRows, paymentSearchTerm, paymentStatusFilter])
const totalPaymentPages = Math.max(1, Math.ceil(filteredBranchPaymentRows.length / BRANCH_PAYMENTS_PER_PAGE))
const safePaymentPage = Math.min(paymentPage, totalPaymentPages)
const visibleBranchPaymentRows = useMemo(() => {
  const start = (safePaymentPage - 1) * BRANCH_PAYMENTS_PER_PAGE
  return filteredBranchPaymentRows.slice(start, start + BRANCH_PAYMENTS_PER_PAGE)
}, [filteredBranchPaymentRows, safePaymentPage])

const totalPaymentHistoryPages = Math.max(1, Math.ceil(groupedPaymentHistoryRecords.length / BRANCH_PAYMENT_HISTORY_PER_PAGE))
const safePaymentHistoryPage = Math.min(paymentHistoryPage, totalPaymentHistoryPages)
const visiblePaymentHistoryRecords = useMemo(() => {
    const start = (safePaymentHistoryPage - 1) * BRANCH_PAYMENT_HISTORY_PER_PAGE
    return groupedPaymentHistoryRecords.slice(start, start + BRANCH_PAYMENT_HISTORY_PER_PAGE)
  }, [groupedPaymentHistoryRecords, safePaymentHistoryPage])
const isPaymentHistoryLoading = isBranchStudentsLoading

  const activePaymentHistoryActionRecord = useMemo(
    () =>
      allPaymentHistoryRecords.find((record) => record.id === paymentHistoryActionMenuId) ||
      visiblePaymentHistoryRecords.find((record) => record.id === paymentHistoryActionMenuId) ||
      null,
    [allPaymentHistoryRecords, paymentHistoryActionMenuId, visiblePaymentHistoryRecords],
  )

const branchStudentsForDisplay = useMemo(
  () =>
    enrichStudentsWithFacultyReferences(
      branchStudents,
      branchFacultyRecords.length ? branchFacultyRecords : facultyList,
      branchCourseCards,
    ),
  [branchCourseCards, branchFacultyRecords, branchStudents, facultyList],
)

  const selectedPaymentHistoryDetails = useMemo(() => {
    if (!selectedPaymentHistory) return null

    const selectedKeys = new Set(
      [
        selectedPaymentHistory.studentId,
        selectedPaymentHistory.studentRecordId,
        selectedPaymentHistory.branchStudentId,
        selectedPaymentHistory.student?.studentId,
        selectedPaymentHistory.student?.id,
      ]
        .map((value) => String(value || '').trim().toLowerCase())
        .filter(Boolean),
    )

    const matchedStudent =
      branchStudentsForDisplay.find((candidate) => {
        const candidateKeys = getBranchStudentLookupKeys(candidate)
        return candidateKeys.some((key) => selectedKeys.has(key))
      }) ||
      branchStudents.find((candidate) => {
        const candidateKeys = getBranchStudentLookupKeys(candidate)
        return candidateKeys.some((key) => selectedKeys.has(key))
      }) ||
      null

    const resolvedStudent = matchedStudent
      ? {
          ...matchedStudent,
          studentName: String(
            matchedStudent.studentName || selectedPaymentHistory.studentName || '-',
          ).trim(),
          studentId: String(
            matchedStudent.studentId || selectedPaymentHistory.studentId || '-',
          ).trim(),
          status: String(
            matchedStudent.status ||
            selectedPaymentHistory.studentStatus ||
            selectedPaymentHistory.status ||
            'Active',
          ).trim(),
          courseName: String(
            selectedPaymentHistory.courseBreakdown?.length > 1
              ? selectedPaymentHistory.courseBreakdown.map((item) => item.course).join(' + ')
              : matchedStudent.courseName ||
                matchedStudent.courseInterested ||
                selectedPaymentHistory.course ||
                selectedPaymentHistory.courseName ||
                matchedStudent.course?.name ||
                '-',
          ).trim(),
          admissionDate: String(
            matchedStudent.admissionDate ||
            selectedPaymentHistory.admissionDate ||
            selectedPaymentHistory.dateRaw ||
            selectedPaymentHistory.paymentDate ||
            '',
          ).trim(),
          batchName: String(
            matchedStudent.batchName ||
            matchedStudent.batch ||
            selectedPaymentHistory.batchName ||
            selectedPaymentHistory.batch ||
            '-',
          ).trim(),
          facultyName: String(
            matchedStudent.facultyName ||
            matchedStudent.faculty ||
            matchedStudent.course?.facultyName ||
            selectedPaymentHistory.facultyName ||
            selectedPaymentHistory.faculty ||
            '-',
          ).trim(),
          courseDuration: String(
            matchedStudent.courseDuration ||
            matchedStudent.course?.duration ||
            matchedStudent.course?.courseDuration ||
            selectedPaymentHistory.courseDuration ||
            selectedPaymentHistory.duration ||
            '-',
          ).trim(),
          paymentMode: String(
            matchedStudent.paymentMode ||
            selectedPaymentHistory.paymentMode ||
            selectedPaymentHistory.mode ||
            'Installment',
          ).trim(),
          installmentSchedule: Array.isArray(matchedStudent.installmentSchedule)
            ? matchedStudent.installmentSchedule
            : [],
        }
      : {
          studentName: String(selectedPaymentHistory.studentName || '-').trim(),
          studentId: String(selectedPaymentHistory.studentId || '-').trim(),
          status: String(selectedPaymentHistory.studentStatus || selectedPaymentHistory.status || 'Active').trim(),
          courseName: String(selectedPaymentHistory.course || selectedPaymentHistory.courseName || '-').trim(),
          admissionDate: String(selectedPaymentHistory.admissionDate || selectedPaymentHistory.dateRaw || selectedPaymentHistory.paymentDate || '').trim(),
          batchName: String(selectedPaymentHistory.batchName || selectedPaymentHistory.batch || '-').trim(),
          facultyName: String(selectedPaymentHistory.facultyName || selectedPaymentHistory.faculty || '-').trim(),
          courseDuration: String(selectedPaymentHistory.courseDuration || selectedPaymentHistory.duration || '-').trim(),
          paymentMode: String(selectedPaymentHistory.paymentMode || selectedPaymentHistory.mode || 'Installment').trim(),
          installmentSchedule: [],
        }

    const coursePaymentRows = matchedStudent ? getBranchStudentCourseRows(matchedStudent) : []
    const arrangementValue = String(
      matchedStudent?.arrangementType ||
      matchedStudent?.enrollmentType ||
      matchedStudent?.courseArrangement ||
      selectedPaymentHistory.arrangementType ||
      selectedPaymentHistory.enrollmentType ||
      '',
    ).trim().toUpperCase()
    const hasMultiCoursePaymentRecord = Array.isArray(selectedPaymentHistory.courseBreakdown) && selectedPaymentHistory.courseBreakdown.length > 1
    const isSequentialStudent = arrangementValue === 'SEQUENTIAL' || (coursePaymentRows.length > 1 && !hasMultiCoursePaymentRecord)
    const selectedCourseName = String(selectedPaymentHistory.course || selectedPaymentHistory.courseName || '').trim().toLowerCase()
    const sequentialCourseRows = isSequentialStudent && coursePaymentRows.length > 1
      ? coursePaymentRows.filter(({ student: courseStudent }) => (
          String(courseStudent.courseName || '').trim().toLowerCase() === selectedCourseName ||
          (selectedPaymentHistory.courseId && String(courseStudent.courseId || '').trim() === String(selectedPaymentHistory.courseId).trim())
        )).slice(0, 1)
      : coursePaymentRows
    const displayCoursePaymentRows = isSequentialStudent && coursePaymentRows.length > 1
      ? (sequentialCourseRows.length ? sequentialCourseRows : coursePaymentRows.slice(0, 1))
      : sequentialCourseRows
    const paymentSummary = displayCoursePaymentRows.length === 1 && coursePaymentRows.length > 1
      ? displayCoursePaymentRows[0].summary
      : displayCoursePaymentRows.length > 1
      ? {
          ...computeBranchStudentPaymentSummary(resolvedStudent),
          totalFee: displayCoursePaymentRows.reduce((sum, row) => sum + Number(row.summary.totalFee || 0), 0),
          paidAmount: displayCoursePaymentRows.reduce((sum, row) => sum + Number(row.summary.paidAmount || 0), 0),
          pendingAmount: displayCoursePaymentRows.reduce((sum, row) => sum + Number(row.summary.pendingAmount || 0), 0),
          nextInstallment: displayCoursePaymentRows
            .map((row) => row.summary.nextInstallment)
            .find(Boolean) || null,
          nextInstallmentAmount: displayCoursePaymentRows.reduce((sum, row) => sum + Number(row.summary.nextInstallmentAmount || 0), 0),
          nextDueDate: displayCoursePaymentRows
            .map((row) => row.summary.nextDueDate)
            .filter(Boolean)
            .sort()[0] || null,
          paymentStatus: displayCoursePaymentRows.every((row) => row.summary.paymentStatus === 'Completed')
            ? 'Completed'
            : displayCoursePaymentRows.some((row) => row.summary.paymentStatus === 'Overdue')
              ? 'Overdue'
              : displayCoursePaymentRows.some((row) => row.summary.paidAmount > 0)
                ? 'Partially Paid'
                : 'Pending',
        }
      : computeBranchStudentPaymentSummary(resolvedStudent)
    const installmentSchedule = getDashboardInstallments(resolvedStudent)
    const paymentHistoryRecords = (selectedKeys.size
      ? allPaymentHistoryRecords.filter((record) => {
          const recordKeys = [
            record.studentId,
            record.studentRecordId,
            record.branchStudentId,
          ]
            .map((value) => String(value || '').trim().toLowerCase())
            .filter(Boolean)

          return recordKeys.some((key) => selectedKeys.has(key))
        })
      : [selectedPaymentHistory]
    )
      .slice()
      .sort((left, right) => new Date(right.dateRaw || right.paymentDate || 0).getTime() - new Date(left.dateRaw || left.paymentDate || 0).getTime())
    const displayPaymentHistoryRecords = isSequentialStudent && selectedCourseName
      ? paymentHistoryRecords.filter((record) => String(record.course || record.courseName || '').trim().toLowerCase() === selectedCourseName)
      : paymentHistoryRecords

    const scopedInstallmentSchedule = displayCoursePaymentRows.length === 1 && coursePaymentRows.length > 1
      ? (displayCoursePaymentRows[0].student.installmentSchedule || []).map((installment, index) => ({
          ...installment,
          originalInstallmentNumber: installment.installmentNumber || installment.number || index + 1,
          installmentNumber: index + 1,
          number: index + 1,
        }))
      : installmentSchedule
    const installmentRows = scopedInstallmentSchedule.length
      ? scopedInstallmentSchedule.map((installment, index) => {
          const installmentNumber = Number(
            installment.installmentNumber || installment.number || index + 1,
          ) || index + 1
          const paymentRecord = displayPaymentHistoryRecords.find((record) => {
            const recordInstallmentNumber = getBranchPaymentHistoryInstallmentNumber(record)
            return recordInstallmentNumber === installmentNumber || recordInstallmentNumber === Number(installment.originalInstallmentNumber || 0)
          }) || null
          const amount = Number(installment.amount ?? installment.installmentAmount ?? 0)
          const paidAmount = Number(installment.paidAmount ?? installment.amountPaid ?? paymentRecord?.amount ?? 0)
          const dueDate = installment.dueDate || installment.date || ''
          const dueDateValue = dueDate ? new Date(dueDate) : null
          const isPaid = paidAmount >= amount && amount > 0
          const isOverdue = !isPaid && dueDateValue && !Number.isNaN(dueDateValue.getTime()) && dueDateValue < new Date()
          const status = String(installment.status || '').trim() || (isPaid ? 'Paid' : isOverdue ? 'Due' : paidAmount > 0 ? 'Pending' : 'Pending')
          return {
            installmentNumber,
            installmentLabel: `${installmentNumber}/${scopedInstallmentSchedule.length}`,
            amount,
            paidAmount,
            dueDate,
            paymentMode: paidAmount > 0
              ? paymentRecord
                ? formatBranchPaymentMode(paymentRecord)
                : String(installment.paymentMode || resolvedStudent.paymentMode || '-').trim()
              : '-',
            paidDate: paidAmount > 0
              ? paymentRecord
                ? formatBranchPaymentDate(paymentRecord.dateRaw || paymentRecord.paymentDate || paymentRecord.date)
                : formatBranchPaymentDate(installment.paymentDate || installment.paidAt || installment.paidDate || '')
              : '-',
            receiptNumber: paymentRecord ? getBranchPaymentReceiptNumber(paymentRecord) : String(installment.receiptNumber || installment.receiptNo || installment.receipt || '').trim(),
            transactionReference: paymentRecord ? getBranchPaymentTransactionReference(paymentRecord) : String(installment.transactionReference || installment.transactionRef || '').trim(),
            status: isPaid ? 'Paid' : isOverdue ? 'Due' : status,
            statusTone: isPaid ? 'paid' : isOverdue ? 'overdue' : paidAmount > 0 ? 'partial' : 'pending',
          }
        })
      : displayPaymentHistoryRecords.map((record, index) => {
          const installmentNumber = getBranchPaymentHistoryInstallmentNumber(record)
          const amount = Number(record.amount || 0)
          const paidDate = formatBranchPaymentDate(record.dateRaw || record.paymentDate || record.date)
          const statusTone = getBranchPaymentStatusTone(record)
          return {
            installmentNumber,
            installmentLabel: installmentNumber ? `${installmentNumber}/-` : `Payment ${index + 1}`,
            amount,
            paidAmount: amount,
            dueDate: record.dueDate || record.nextDueDate || '',
            paymentMode: formatBranchPaymentMode(record),
            paidDate,
            receiptNumber: getBranchPaymentReceiptNumber(record),
            transactionReference: getBranchPaymentTransactionReference(record),
            status: getBranchPaymentStatusLabel(record),
            statusTone,
          }
        })

    const paymentHistoryRows = displayPaymentHistoryRecords.map((record) => {
      const installmentNumber = getBranchPaymentHistoryInstallmentNumber(record)
      const recordCourseRow = coursePaymentRows.find(({ student: courseStudent }) => (
        String(courseStudent.courseName || '').trim().toLowerCase() === String(record.course || record.courseName || '').trim().toLowerCase() ||
        (record.courseId && String(courseStudent.courseId || '').trim() === String(record.courseId).trim())
      ))
      const courseInstallmentCount = recordCourseRow?.student?.installmentSchedule?.length || installmentSchedule.length
      const courseScheduleIndex = recordCourseRow?.student?.installmentSchedule?.findIndex((installment, index) => (
        Number(installment.installmentNumber || installment.number || index + 1) === installmentNumber
      )) ?? -1
      const displayInstallmentNumber = courseScheduleIndex >= 0 ? courseScheduleIndex + 1 : installmentNumber
      return {
        ...record,
        installmentNumber,
        displayInstallmentNumber,
        installmentLabel: displayInstallmentNumber
          ? `${displayInstallmentNumber}/${courseInstallmentCount || '-'}`
          : '-',
        paymentModeLabel: formatBranchPaymentMode(record),
        paymentStatusLabel: getBranchPaymentStatusLabel(record),
        paymentStatusTone: getBranchPaymentStatusTone(record),
        receiptNumber: getBranchPaymentReceiptNumber(record),
        transactionReference: getBranchPaymentTransactionReference(record),
        paymentDateLabel: formatBranchPaymentDate(record.dateRaw || record.paymentDate || record.date),
      }
    })

    const nextInstallmentRecord = paymentHistoryRecords.find((record) => {
      const installmentNumber = getBranchPaymentHistoryInstallmentNumber(record)
      return installmentNumber && paymentSummary.nextInstallment?.installmentNumber === installmentNumber
    }) || null

    return {
      student: resolvedStudent,
      paymentSummary,
      coursePaymentRows: displayCoursePaymentRows,
      installmentRows,
      paymentHistoryRows,
      nextInstallmentRecord,
    }
  }, [allPaymentHistoryRecords, branchStudents, branchStudentsForDisplay, selectedPaymentHistory])

  const handleDownloadSelectedPaymentReceipt = useCallback((paymentRecord = selectedPaymentHistoryDetails?.paymentHistoryRows?.[0] || selectedPaymentHistory || null) => {
    if (!paymentRecord || !selectedPaymentHistoryDetails?.student) return

    downloadBranchStudentReceipt(paymentRecord, selectedPaymentHistoryDetails.student, {
      branchProfile,
      branchLocation,
      branchEmail,
      branchAdminDisplay,
    })
  }, [branchAdminDisplay, branchEmail, branchLocation, branchProfile, selectedPaymentHistory, selectedPaymentHistoryDetails])

const branchTodayWorkEntriesByStudent = useMemo(() => {
  const sortedEntries = [...facultyTodayWorkEntries].sort(
    (left, right) => new Date(right?.createdAt || 0).getTime() - new Date(left?.createdAt || 0).getTime(),
  )

  const mapping = new Map()

  branchStudentsForDisplay.forEach((student) => {
    const studentKey = normalizeWorkStudentId(student?.id || student?.studentId || '')
    if (!studentKey) return

    const matchedEntry = sortedEntries.find((entry) => isFacultyWorkEntryForStudent(entry, student))
    if (matchedEntry) {
      mapping.set(studentKey, matchedEntry)
    }
  })

  return mapping
}, [branchStudentsForDisplay, facultyTodayWorkEntries])

  const resolveBranchLedgerStudent = useCallback((studentLike = {}) => {
    const lookupKeys = getBranchStudentLookupKeys(studentLike)
    const studentName = String(studentLike.studentName || studentLike.name || '-').trim()
    const studentId = String(studentLike.studentId || studentLike.id || '').trim()

    const matchedStudent = branchStudents.find((candidate) => {
      const candidateKeys = getBranchStudentLookupKeys(candidate)
      return lookupKeys.some((key) => candidateKeys.includes(key))
    })

    if (matchedStudent) {
      return matchedStudent
    }

    return {
      ...studentLike,
      studentId,
      studentName,
      courseName: String(
        studentLike.courseName ||
        studentLike.courseInterested ||
        studentLike.course?.name ||
        '',
      ).trim(),
    }
  }, [branchStudents])

  const openBranchLedger = useCallback(async (studentLike = {}) => {
    const student = resolveBranchLedgerStudent(studentLike)
    setLedgerStudent(student)
    setLedgerLoading(true)
    setLedgerError('')
    setLedgerView({ entries: [], summary: null, source: 'backend' })

    try {
      setLedgerView({
        ...(student.studentId ? await getBranchStudentLedger(student.studentId) : { entries: [], summary: null }),
        source: 'backend',
      })
    } catch (error) {
      console.error('Failed to load branch student ledger:', error)
      setLedgerError('Unable to load ledger from backend. Please try again.')
      setLedgerView({ entries: [], summary: null, source: 'backend' })
    } finally {
      setLedgerLoading(false)
    }
  }, [resolveBranchLedgerStudent])

  const handleOpenBranchLedger = useCallback((event, studentLike = {}) => {
    event?.preventDefault?.()
    event?.stopPropagation?.()
    void openBranchLedger(studentLike)
  }, [openBranchLedger])

  const closeBranchLedger = useCallback(() => {
    setLedgerStudent(null)
    setLedgerView({ entries: [], summary: null, source: 'backend' })
    setLedgerLoading(false)
    setLedgerError('')
  }, [])

  useEffect(() => {
    if (!ledgerStudent || typeof document === 'undefined') return undefined

    const html = document.documentElement
    const body = document.body
    const scrollY = window.scrollY
    const previousHtmlOverflow = html.style.overflow
    const previousBodyStyles = {
      overflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
    }

    html.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    body.style.position = 'fixed'
    body.style.top = `-${scrollY}px`
    body.style.width = '100%'

    return () => {
      html.style.overflow = previousHtmlOverflow
      body.style.overflow = previousBodyStyles.overflow
      body.style.position = previousBodyStyles.position
      body.style.top = previousBodyStyles.top
      body.style.width = previousBodyStyles.width
      window.scrollTo(0, scrollY)
    }
  }, [ledgerStudent])

useEffect(() => {
  setPaymentHistoryPage(1)
}, [appliedPaymentHistorySearch, paymentHistoryDate, paymentHistoryFilter, paymentModeFilter])

  const studentFilterOptions = useMemo(() => {
    const courses = new Map()
    const statuses = new Map()

    branchStudentsForDisplay.forEach((student) => {
      const courseValue = String(student?.courseId || student?.branchCourseId || student?.courseName || student?.courseInterested || student?.course?.name || '').trim()
      const courseLabel = String(student?.courseName || student?.courseInterested || student?.course?.name || courseValue).trim()
      const statusValue = String(student?.status || student?.recordStatus || student?.studentStatus || 'Active').trim()

      if (courseValue && courseLabel) courses.set(courseValue, courseLabel)
      if (statusValue) statuses.set(statusValue.toLowerCase(), statusValue)
    })

    return {
      courses: [...courses.entries()].sort((left, right) => left[1].localeCompare(right[1])),
      statuses: [...statuses.entries()].sort((left, right) => left[1].localeCompare(right[1])),
    }
  }, [branchStudentsForDisplay])

  const studentLifecycleFilterOptions = [
    { value: 'discontinued', label: 'Discontinued' },
  ]
  const isCourseCompletedFilter = String(studentStatusFilter || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]/g, '') === 'coursecompleted'

  const courseCompletedStudentKeys = useMemo(() => {
    if (!isBranchAcademicProgressLoaded) return new Set()
    const completedKeys = new Set()
    branchStudentsForDisplay.forEach((student) => {
      const entries = Array.isArray(student?.courseEnrollments) && student.courseEnrollments.length
        ? student.courseEnrollments
        : Array.isArray(student?.courses) && student.courses.length
          ? student.courses
          : [{
              courseId: student?.courseId,
              courseName: student?.courseName || student?.courseInterested || student?.course?.name,
              courseProgress: student?.courseProgress ?? student?.courseCompletionPercentage ?? student?.progress,
              courseCompletedAt: student?.courseCompletedAt,
            }]
      const isCompleted = entries.some((entry) => {
        const courseId = String(entry?.courseId || entry?.id || entry?.course?.id || student?.courseId || '').trim()
        const courseName = String(entry?.courseName || entry?.name || entry?.course?.name || student?.courseName || student?.courseInterested || '').trim()
        const catalogCourse = branchCourseCards.find((course) => (
          (courseId && String(course?.id || '').trim() === courseId)
          || String(course?.name || '').trim().toLowerCase() === courseName.toLowerCase()
        ))
        const workProgress = catalogCourse
          ? Number(buildFacultyTodayWorkProgressSummary(facultyTodayWorkEntries, catalogCourse, { ...student, courseId, courseName })?.courseProgress)
          : Number.NaN
        const savedProgress = Number(entry?.courseProgress ?? entry?.courseCompletionPercentage ?? entry?.progress ?? (entries.length === 1 ? student?.courseProgress : NaN))
        const progress = Math.max(
          Number.isFinite(savedProgress) ? savedProgress : 0,
          Number.isFinite(workProgress) ? workProgress : 0,
        )
        return isCourseCompletionComplete(student, courseId, courseName, progress, branchAcademicProgressByStudent, catalogCourse)
      })
      if (isCompleted) completedKeys.add(String(student?.studentId || student?.id || '').trim().toLowerCase())
    })
    return completedKeys
  }, [branchAcademicProgressByStudent, branchCourseCards, branchStudentsForDisplay, facultyTodayWorkEntries, isBranchAcademicProgressLoaded])

  const filteredBranchStudents = useMemo(() => {
    if (!isBranchAcademicProgressLoaded) return []
    const q = appliedStudentSearchTerm.trim().toLowerCase()
    return operationalBranchStudents
      .filter((student) => {
        if (!q) return true
        return [student?.studentId, student?.studentName, student?.email, student?.phone]
          .some((value) => String(value || '').toLowerCase().includes(q))
      })
      .filter((student) => {
        if (studentCourseFilter === 'all') return true
        const courseValue = String(student?.courseId || student?.branchCourseId || student?.courseName || student?.courseInterested || student?.course?.name || '').trim()
        return courseValue.toLowerCase() === String(studentCourseFilter).toLowerCase()
      })
      .filter((student) => {
        if (studentStatusFilter === 'all') return true
        const isDiscontinued = Boolean(
          student?.isDiscontinued
          || String(student?.discontinuationStatus || '').trim().toUpperCase() === 'APPROVED'
          || String(student?.status || student?.recordStatus || student?.studentStatus || '').trim().toUpperCase() === 'DISCONTINUED',
        )
        if (studentStatusFilter === 'discontinued') return isDiscontinued
        if (isCourseCompletedFilter) {
          const studentKey = String(student?.studentId || student?.id || '').trim().toLowerCase()
          return !isDiscontinued && courseCompletedStudentKeys.has(studentKey)
        }
        const statusValue = String(student?.status || student?.recordStatus || student?.studentStatus || 'Active').trim().toLowerCase()
        return statusValue === String(studentStatusFilter).toLowerCase()
      })
      .sort((left, right) => {
        const leftValue = studentSortBy === 'name'
          ? (left?.studentName || '')
          : studentSortBy === 'course'
            ? (left?.courseName || left?.courseInterested || left?.course?.name || '')
            : studentSortBy === 'status'
              ? (left?.status || left?.recordStatus || left?.studentStatus || 'Active')
              : (left?.createdAt || left?.admissionDate || '')
        const rightValue = studentSortBy === 'name'
          ? (right?.studentName || '')
          : studentSortBy === 'course'
            ? (right?.courseName || right?.courseInterested || right?.course?.name || '')
            : studentSortBy === 'status'
              ? (right?.status || right?.recordStatus || right?.studentStatus || 'Active')
              : (right?.createdAt || right?.admissionDate || '')
        const comparison = String(leftValue).localeCompare(String(rightValue), undefined, { numeric: true, sensitivity: 'base' })
        return studentSortOrder === 'asc' ? comparison : -comparison
      })
  }, [appliedStudentSearchTerm, courseCompletedStudentKeys, isBranchAcademicProgressLoaded, isCourseCompletedFilter, operationalBranchStudents, studentCourseFilter, studentSortBy, studentSortOrder, studentStatusFilter])

  const totalStudentPages = isCourseCompletedFilter
    ? 1
    : Math.max(1, Math.ceil(filteredBranchStudents.length / BRANCH_STUDENTS_PER_PAGE))
  const safeStudentPage = Math.min(studentPage, totalStudentPages)
  const visibleBranchStudents = useMemo(() => {
    if (isCourseCompletedFilter) return filteredBranchStudents
    const start = (safeStudentPage - 1) * BRANCH_STUDENTS_PER_PAGE
    return filteredBranchStudents.slice(start, start + BRANCH_STUDENTS_PER_PAGE)
  }, [filteredBranchStudents, isCourseCompletedFilter, safeStudentPage])

  useEffect(() => {
    // Academic completion reports are expensive: the backend loads both the
    // academic and syllabus report for every requested student. They are only
    // needed by the Completed Students view (or the explicit Course Completed
    // filter), so keep them out of the initial dashboard load.
    const shouldLoadAcademicProgress =
      activeSection === 'completed-students'
      || (activeSection === 'students' && isCourseCompletedFilter)

    if (!shouldLoadAcademicProgress) {
      setBranchAcademicProgressByStudent(new Map())
      setIsBranchAcademicProgressLoaded(true)
      return undefined
    }

    if (!branchStudentsForDisplay.length) {
      setBranchAcademicProgressByStudent(new Map())
      setIsBranchAcademicProgressLoaded(true)
      return undefined
    }

    let active = true
    setIsBranchAcademicProgressLoaded(false)
    const branchIdForReports = branchStudentScope.id || branchStudentScope.branchCode || ''
    const reportCandidates = branchStudentsForDisplay.filter((student) => {
      const entries = Array.isArray(student?.courseEnrollments) && student.courseEnrollments.length
        ? student.courseEnrollments
        : Array.isArray(student?.courses) && student.courses.length
          ? student.courses
          : [{
              courseId: student?.courseId,
              courseName: student?.courseName || student?.courseInterested || student?.course?.name,
              courseProgress: student?.courseProgress ?? student?.courseCompletionPercentage ?? student?.progress,
            }]
      return entries.some((entry) => {
        const courseId = String(entry?.courseId || entry?.id || entry?.course?.id || student?.courseId || '').trim()
        const courseName = String(entry?.courseName || entry?.name || entry?.course?.name || student?.courseName || student?.courseInterested || '').trim()
        const catalogCourse = branchCourseCards.find((course) => (
          (courseId && String(course?.id || '').trim() === courseId)
          || String(course?.name || '').trim().toLowerCase() === courseName.toLowerCase()
        ))
        const savedProgress = Number(entry?.courseProgress ?? entry?.courseCompletionPercentage ?? entry?.progress ?? (entries.length === 1 ? student?.courseProgress : NaN))
        const workProgress = catalogCourse
          ? Number(buildFacultyTodayWorkProgressSummary(facultyTodayWorkEntries, catalogCourse, { ...student, courseId, courseName })?.courseProgress)
          : Number.NaN
        return Math.max(
          Number.isFinite(savedProgress) ? savedProgress : 0,
          Number.isFinite(workProgress) ? workProgress : 0,
        ) >= 100
      })
    })

    if (!reportCandidates.length) {
      setBranchAcademicProgressByStudent(new Map())
      setIsBranchAcademicProgressLoaded(true)
      return undefined
    }

    const requestedStudentIds = reportCandidates
      .map((student) => String(student?.studentId || student?.id || "").trim())
      .filter(Boolean)

    getBranchStudentReportCompletionSummaries(requestedStudentIds, branchIdForReports)
      .then((reportSummaries) => {
        if (!active) return
        const reportsByStudent = new Map()
        reportSummaries.forEach((summary) => {
          const normalizedStudentId = String(summary?.studentId || "").trim().toLowerCase()
          if (!normalizedStudentId) return
          reportsByStudent.set(normalizedStudentId, summary)
          const recordId = String(summary?.recordId || "").trim().toLowerCase()
          if (recordId) reportsByStudent.set(recordId, summary)
        })

        const next = new Map()
        reportCandidates.forEach((student) => {
          const studentId = String(student?.studentId || student?.id || "").trim()
          if (!studentId) return
          const summary = reportsByStudent.get(studentId.toLowerCase())
          if (!summary) return

          const academicResponse = summary.academicReport || {}
          const syllabusResponse = summary.syllabusReport || {}
          const academicPayload = academicResponse?.data || academicResponse
          const syllabusPayload = syllabusResponse?.data || syllabusResponse
          const syllabusEvaluations = (Array.isArray(syllabusPayload?.items) ? syllabusPayload.items : []).map((item) => ({
            ...item,
            evaluationId: item.evaluationId || item.id,
            courseId: item.courseId || null,
            status: item.status || "SUBMITTED",
          }))
          const mergedResponse = {
            ...academicPayload,
            evaluations: [
              ...(Array.isArray(academicPayload?.evaluations) ? academicPayload.evaluations : []),
              ...syllabusEvaluations,
            ],
          }
          next.set(studentId.toLowerCase(), getAcademicProgressIndex(mergedResponse))
        })

        setBranchAcademicProgressByStudent(next)
        setIsBranchAcademicProgressLoaded(true)
      })
      .catch(() => {
        if (!active) return
        setBranchAcademicProgressByStudent(new Map())
        setIsBranchAcademicProgressLoaded(true)
      })

    return () => { active = false }
  }, [activeSection, branchCourseCards, branchStudentScope.branchCode, branchStudentScope.id, branchStudentsForDisplay, facultyTodayWorkEntries, isCourseCompletedFilter])

  const branchStudentCourseProgressByKey = useMemo(() => {
    const progressByStudentKey = new Map()

    branchStudentsForDisplay.forEach((student) => {
      const studentKeys = getBranchStudentLookupKeys(student)
      if (!studentKeys.length) return

      const storedProgress = Number(
        student?.courseProgress ??
        student?.courseCompletionPercentage ??
        student?.progress ??
        NaN,
      )
      if (Number.isFinite(storedProgress)) {
        studentKeys.forEach((key) => {
          progressByStudentKey.set(key, Math.min(100, Math.max(0, storedProgress)))
        })
        return
      }

      const course = resolveBranchStudentCourse(student, branchCourseCards)
      const matchedEntry = branchTodayWorkEntriesByStudent.get(studentKeys[0]) || null
      const resolvedCourse = course || (matchedEntry
        ? branchCourseCards.find((item) => String(item?.id || '').trim() === String(matchedEntry?.courseId || '').trim()) || null
        : null)
      const progressSummary = resolvedCourse
        ? buildFacultyTodayWorkProgressSummary(facultyTodayWorkEntries, resolvedCourse, student)
        : null
      const courseProgress = Number(progressSummary?.courseProgress)

      const normalizedProgress = Number.isFinite(courseProgress)
        ? Math.min(100, Math.max(0, courseProgress))
        : null

      studentKeys.forEach((key) => {
        progressByStudentKey.set(key, normalizedProgress)
      })
    })

    return progressByStudentKey
  }, [branchCourseCards, branchStudentsForDisplay, branchTodayWorkEntriesByStudent, facultyTodayWorkEntries])

  const completedStudentsForLifecycle = useMemo(() => {
    if (!isBranchAcademicProgressLoaded) return []
    return branchStudentsForDisplay.flatMap((student) => {
      const entries = Array.isArray(student?.courseEnrollments) && student.courseEnrollments.length
        ? student.courseEnrollments
        : Array.isArray(student?.courses) && student.courses.length
          ? student.courses
          : [{
              courseId: student?.courseId,
              courseName: student?.courseName || student?.courseInterested || student?.course?.name,
              courseProgress: student?.courseProgress ?? student?.courseCompletionPercentage ?? student?.progress,
            }]
      return entries.filter((entry) => {
        const courseId = String(entry?.courseId || entry?.id || entry?.course?.id || student?.courseId || '').trim()
        const courseName = String(entry?.courseName || entry?.name || entry?.course?.name || student?.courseName || student?.courseInterested || '').trim()
        const catalogCourse = branchCourseCards.find((course) => (
          (courseId && String(course?.id || '').trim() === courseId)
          || String(course?.name || '').trim().toLowerCase() === courseName.toLowerCase()
        ))
        const workProgress = catalogCourse
          ? Number(buildFacultyTodayWorkProgressSummary(facultyTodayWorkEntries, catalogCourse, { ...student, courseId, courseName })?.courseProgress)
          : Number.NaN
        const savedProgress = Number(entry?.courseProgress ?? entry?.courseCompletionPercentage ?? entry?.progress ?? (entries.length === 1 ? student?.courseProgress : NaN))
        const progress = Math.max(
          Number.isFinite(savedProgress) ? savedProgress : 0,
          Number.isFinite(workProgress) ? workProgress : 0,
        )
        return isCourseCompletionComplete(student, courseId, courseName, progress, branchAcademicProgressByStudent, catalogCourse)
          || Boolean(entry?.courseCompletedAt || entry?.completedAt)
      }).map((entry) => ({
        ...student,
        courseId: entry?.courseId || entry?.id || entry?.course?.id || student?.courseId || '',
        courseName: entry?.courseName || entry?.name || entry?.course?.name || student?.courseName || student?.courseInterested || '',
        courseInterested: entry?.courseName || entry?.name || entry?.course?.name || student?.courseInterested || '',
        courseProgress: entry?.courseProgress ?? entry?.courseCompletionPercentage ?? entry?.progress ?? student?.courseProgress,
      }))
    })
  }, [branchAcademicProgressByStudent, branchBatchGroups, branchCourseCards, branchStudentsForDisplay, facultyTodayWorkEntries, isBranchAcademicProgressLoaded])

  const branchStudentProgressByNotificationKey = useMemo(() => {
    const progressByStudentKey = new Map()

    branchNotificationRecords.forEach((notification) => {
      const kind = String(notification?.kind || '').trim().toLowerCase()
      if (!kind.endsWith('progress-status')) return

      const studentKey = normalizeBranchStudentLookupKey({
        studentId: notification?.studentId,
      })
      const courseProgress = Number(notification?.courseProgress)

      if (!studentKey || !Number.isFinite(courseProgress)) return

      progressByStudentKey.set(studentKey, Math.min(100, Math.max(0, courseProgress)))
    })

    return progressByStudentKey
  }, [branchNotificationRecords])

  useEffect(() => {
    if (!branchStudentsForDisplay.length || !branchCourseCards.length || !facultyTodayWorkEntries.length) {
      return undefined
    }

    const updates = branchStudentsForDisplay
      .map((student) => {
        const studentKey = normalizeBranchStudentLookupKey(student)
        if (!studentKey) return null

        const hasExplicitProgressValue =
          student?.courseProgress !== undefined ||
          student?.courseCompletionPercentage !== undefined ||
          student?.progress !== undefined

        if (hasExplicitProgressValue) {
          return null
        }

        const course = resolveBranchStudentCourse(student, branchCourseCards)
        const matchedEntry = branchTodayWorkEntriesByStudent.get(studentKey) || null
        const resolvedCourse = course || (matchedEntry
          ? branchCourseCards.find((item) => String(item?.id || '').trim() === String(matchedEntry?.courseId || '').trim()) || null
          : null)
        if (!resolvedCourse) return null

        const progressSummary = buildFacultyTodayWorkProgressSummary(facultyTodayWorkEntries, resolvedCourse, student)
        const computedProgress = Number(progressSummary?.courseProgress)
        if (!Number.isFinite(computedProgress)) return null

        const normalizedProgress = Math.min(100, Math.max(0, computedProgress))
        const storedProgress = Number(student?.courseProgress)
        const needsUpdate =
          !Number.isFinite(storedProgress) ||
          Math.abs(storedProgress - normalizedProgress) > 0.01

        if (!needsUpdate) return null

        return {
          ...student,
          courseProgress: normalizedProgress,
        }
      })
      .filter(Boolean)

    if (!updates.length) {
      return undefined
    }

    const signature = updates
      .map((student) => `${String(student.studentId || student.id || '').trim()}:${String(student.courseProgress ?? '').trim()}`)
      .sort()
      .join('|')

    if (!signature || branchCourseProgressBackfillSignatureRef.current === signature) {
      return undefined
    }

    branchCourseProgressBackfillSignatureRef.current = signature

    let cancelled = false

    const runBackfill = async () => {
      try {
        await Promise.allSettled(updates.map((student) => saveBranchStudent(student)))
        if (cancelled) return
        void reloadBranchStudents()
      } catch (error) {
        console.error('Failed to backfill branch course progress:', error)
        branchCourseProgressBackfillSignatureRef.current = ''
      }
    }

    void runBackfill()

    return () => {
      cancelled = true
    }
  }, [branchCourseCards, branchStudentsForDisplay, branchTodayWorkEntriesByStudent, facultyTodayWorkEntries, reloadBranchStudents])

  const studentFormValidationErrors = useMemo(
    () => {
      const nextErrors = validateStudentForm(studentForm, branchStudents)
      if (studentForm.courseId) {
        if (Number(String(selectedStudentCourseAmount || '').replace(/,/g, '')) > 0) {
          delete nextErrors.courseAmount
        }
        if (selectedStudentDiscountSummary.error) {
          nextErrors.studentDiscountAmount = selectedStudentDiscountSummary.error
        } else if (nextErrors.studentDiscountAmount === 'Fixed discount cannot exceed the course amount.'
          || nextErrors.studentDiscountAmount === 'Percentage discount must be between 0 and 100.') {
          delete nextErrors.studentDiscountAmount
        }
      }
      if (
        studentForm.courseId &&
        selectedStudentCourseBatchOptions.length &&
        !hasSelectableStudentBatchOption
      ) {
        nextErrors.batchId = 'No seats available for this course.'
      }

      if (
        studentForm.courseId &&
        studentForm.batchId &&
        selectedStudentBatchOption &&
        selectedStudentBatchOption.isFull &&
        !(studentFormMode === 'edit' && currentStudentSeatKeys.length)
      ) {
        nextErrors.batchId = 'No seats available for this batch.'
      }

      return nextErrors
    },
    [
      branchStudents,
      currentStudentSeatKeys.length,
      hasSelectableStudentBatchOption,
      selectedStudentCourseAmount,
      selectedStudentDiscountSummary,
      selectedStudentBatchOption,
      selectedStudentCourseBatchOptions.length,
      studentForm,
      studentForm.courseId,
      studentForm.batchId,
      studentFormMode,
    ],
  )
  const studentFormStepStatus = useMemo(() => ({
    1: STUDENT_FORM_STEP_ONE_FIELDS.every((field) => !studentFormValidationErrors[field]),
    2: STUDENT_FORM_STEP_TWO_FIELDS.every((field) => !studentFormValidationErrors[field]),
    3: STUDENT_FORM_STEP_THREE_FIELDS.every((field) => !studentFormValidationErrors[field]),
  }), [studentFormValidationErrors])
  const studentFormMaxUnlockedStep = studentFormMode === 'view'
    ? 3
    : studentFormStepStatus[1]
      ? (studentFormStepStatus[2] ? 3 : 2)
      : 1
  const shouldShowStudentError = (field) => Boolean(studentFormTouched[field] && studentFormValidationErrors[field])
  useEffect(() => {
    const normalizedMobile = String(studentForm.mobileNumber || '').replace(/\D/g, '')
    const normalizedParentNumber = String(studentForm.parentSpouseNumber || '').replace(/\D/g, '')
    const requestId = mobileDuplicateCheckRequestRef.current + 1
    mobileDuplicateCheckRequestRef.current = requestId

    if (
      !isStudentFormOpen
      || studentFormMode === 'view'
      || (!/^\d{10}$/.test(normalizedMobile) && !/^\d{10}$/.test(normalizedParentNumber))
      || (!branchStudentScope.id && !branchStudentScope.branchCode)
    ) {
      setStudentPhoneRemoteDuplicates({ mobile: false, parent: false })
      return undefined
    }

    const timeoutId = window.setTimeout(async () => {
      try {
        const numbers = [...new Set([normalizedMobile, normalizedParentNumber].filter((number) => /^\d{10}$/.test(number)))]
        const duplicateResults = await Promise.all(numbers.map(async (number) => {
          const params = new URLSearchParams({
            search: number,
            page: '1',
            limit: '20',
            ...(branchStudentScope.id ? { branchId: branchStudentScope.id } : {}),
          })
          const response = await request(`/branch-students?${params.toString()}`, {
            method: 'GET',
            impersonateBranchId: branchStudentScope.id || undefined,
          })
          const payload = response?.data ?? response
          const records = Array.isArray(payload)
            ? payload
            : Array.isArray(payload?.items)
              ? payload.items
              : Array.isArray(payload?.rows)
                ? payload.rows
                : []
          return [number, records.some((student) => {
            const candidateNumbers = [
              student?.mobileNumber || student?.phoneNumber || student?.phone || student?.studentPhone || '',
              student?.parentSpouseNumber || student?.parentNumber || student?.alternativeNumber || '',
            ].map((value) => String(value).replace(/\D/g, ''))
            return candidateNumbers.includes(number) && !isCurrentStudentRecord(student, studentForm)
          })]
        }))
        const duplicateByNumber = new Map(duplicateResults)
        if (requestId === mobileDuplicateCheckRequestRef.current) {
          setStudentPhoneRemoteDuplicates({
            mobile: Boolean(duplicateByNumber.get(normalizedMobile)),
            parent: Boolean(duplicateByNumber.get(normalizedParentNumber)),
          })
        }
      } catch {
        if (requestId === mobileDuplicateCheckRequestRef.current) {
          setStudentPhoneRemoteDuplicates({ mobile: false, parent: false })
        }
      }
    }, 250)

    return () => window.clearTimeout(timeoutId)
  }, [
    branchStudentScope.branchCode,
    branchStudentScope.id,
    isStudentFormOpen,
    studentForm.emailAddress,
    studentForm.mobileNumber,
    studentForm.parentSpouseNumber,
    studentForm.originalStudentId,
    studentForm.recordId,
    studentFormMode,
  ])

  const studentMobileFieldError = (() => {
    const normalizedMobile = String(studentForm.mobileNumber || '').replace(/\D/g, '')
    if (studentPhoneRemoteDuplicates.mobile || /^\d{10}$/.test(normalizedMobile)) {
      const duplicate = studentPhoneRemoteDuplicates.mobile || branchStudents.some((student) => {
        const candidateNumbers = [
          student?.mobileNumber || student?.phoneNumber || student?.phone || student?.studentPhone || '',
          student?.parentSpouseNumber || student?.parentNumber || student?.alternativeNumber || '',
        ].map((value) => String(value).replace(/\D/g, ''))
        return candidateNumbers.includes(normalizedMobile) && !isCurrentStudentRecord(student, studentForm)
      })
      if (duplicate) return 'Mobile number already exists.'
    }
    return shouldShowStudentError('mobileNumber') ? studentFormValidationErrors.mobileNumber : ''
  })()
  const studentParentNumberFieldError = (() => {
    const normalizedParentNumber = String(studentForm.parentSpouseNumber || '').replace(/\D/g, '')
    if (studentPhoneRemoteDuplicates.parent || /^\d{10}$/.test(normalizedParentNumber)) {
      const duplicate = studentPhoneRemoteDuplicates.parent || branchStudents.some((student) => {
        const candidateNumbers = [
          student?.mobileNumber || student?.phoneNumber || student?.phone || student?.studentPhone || '',
          student?.parentSpouseNumber || student?.parentNumber || student?.alternativeNumber || '',
        ].map((value) => String(value).replace(/\D/g, ''))
        return candidateNumbers.includes(normalizedParentNumber) && !isCurrentStudentRecord(student, studentForm)
      })
      if (duplicate) return 'Parent/Spouse number already exists.'
    }
    return shouldShowStudentError('parentSpouseNumber') ? studentFormValidationErrors.parentSpouseNumber : ''
  })()

  const updateStudentField = (field, value) => {
    setStudentForm((c) => ({
      ...c,
      ...(field === 'classSchedule' || field === 'courseMode'
        ? { batchGroupId: '', batchId: '', batchName: '', batchTiming: '', batchSelectionKey: '', courseStartDate: '', courseEndDate: '' }
        : {}),
      [field]: field === 'studentIdSuffix' ? normalizeStudentIdSuffix(value) : value,
    }))
  }

  const handleStudentIdSuffixChange = (value) => {
    updateStudentField('studentIdSuffix', value)
    setStudentFormTouched((current) => ({
      ...current,
      studentIdSuffix: true,
    }))
  }

  const handleStudentIdSuffixBlur = () => {
    setStudentFormTouched((current) => ({
      ...current,
      studentIdSuffix: true,
    }))
  }

  const touchStudentFields = (fields = []) => {
    setStudentFormTouched((current) => {
      const next = { ...current }
      fields.forEach((field) => {
        next[field] = true
      })
      return next
    })
  }

  const handleStudentStepJump = (targetStep) => {
    const safeTargetStep = Math.min(3, Math.max(1, Number(targetStep) || 1))

    if (studentFormMode === 'view') {
      setStudentFormStep(safeTargetStep)
      return
    }

    if (safeTargetStep <= studentFormMaxUnlockedStep) {
      setStudentFormStep(safeTargetStep)
      return
    }

    const blockedStep = Math.max(1, Math.min(studentFormMaxUnlockedStep, safeTargetStep))
    const blockedFields = STUDENT_FORM_STEP_FIELDS[blockedStep] || []
    touchStudentFields(blockedFields)
    setStudentFormStep(blockedStep)
  }

  const handleStudentStepNext = () => {
    if (studentFormMode === 'view') {
      setStudentFormStep((current) => Math.min(3, current + 1))
      return
    }

    const currentStepFields = STUDENT_FORM_STEP_FIELDS[Math.min(2, studentFormStep)] || []
    touchStudentFields(currentStepFields)

    const hasStepErrors = currentStepFields.some((field) => studentFormValidationErrors[field])
    if (hasStepErrors) return

    setStudentFormStep((current) => Math.min(3, current + 1))
  }

  const handleStudentStepBack = () => {
    setStudentFormStep((current) => Math.max(1, current - 1))
  }

  const openAddStudentForm = async () => {
    if (!hasStudentCreationSetup && !admissionOnlyMode) {
      setIsStudentSetupRequiredOpen(true)
      return
    }

    setStudentFormMode('add')
    studentEditDueDatesRef.current = null
    setStudentCourseSearch('')
    setStudentCourseSearchFocused(false)
    setStudentSelectedCourseIds([])
    setStudentCourseDrafts({})
    setStudentArrangementType('SINGLE')
    setStudentCommonDiscount({ type: 'FIXED', value: '' })
    setStudentFirstCourseId('')
    setStudentCombinedPaymentPlanId('')
    setStudentCombinedPaymentPlan('')
    setStudentFormError('')
    setIsStudentSaving(false)
    setStudentFormStep(1)
    setStudentInstallmentDatesCustomized(false)
    setStudentInstallmentDueDates([])
    studentFeePreviewKeyRef.current = ''
    const initialStudentForm = createInitialStudentForm(branchStudentScope)
    const nextStudentForm = admissionOnlyMode ? initialStudentForm : await resolveStudentLocationForm(initialStudentForm)
    const leadCourseId = String(admissionLead?.courseId || '').trim()
    const selectedLeadCourse = studentCourseOptions.find((course) => String(course.id || '').trim() === leadCourseId)
    if (admissionOnlyMode && admissionLead) {
      const nextForm = applyAdmissionLeadToStudentForm(nextStudentForm, admissionLead)
      nextForm.courseId = selectedLeadCourse?.id || leadCourseId
      nextForm.courseName = selectedLeadCourse?.name || nextForm.courseName
      const leadCourseAmount = String(selectedLeadCourse?.amount || nextForm.totalCourseAmount || nextForm.courseAmount || '').trim()
      nextForm.courseAmount = leadCourseAmount
      nextForm.totalCourseAmount = leadCourseAmount
      nextForm.finalCourseAmount = String(getStudentDiscountSummary({
        totalCourseAmount: leadCourseAmount,
        discountType: nextForm.discountType,
        discountValue: nextForm.discountValue,
      }).finalCourseAmount)
      setStudentSelectedCourseIds(leadCourseId ? [leadCourseId] : [])
      setStudentCourseSearch(selectedLeadCourse?.name || nextForm.courseName)
      setStudentForm(nextForm)
    } else {
      setStudentForm({
        ...nextStudentForm,
        courseStartDate: nextStudentForm.courseStartDate || getTodayValue(),
      })
    }
    setStudentFormTouched({})
    setIsStudentFormOpen(true)
  }

  useEffect(() => {
    if (!admissionOnlyMode || !admissionLead || admissionFormOpenedRef.current === admissionLead.id) return
    admissionFormOpenedRef.current = admissionLead.id
    void openAddStudentForm()
  }, [admissionOnlyMode, admissionLead, branchProfile, isBranchCoursesLoading, openAddStudentForm])

  const closeStudentSetupRequiredPopup = useCallback(() => {
    setIsStudentSetupRequiredOpen(false)
  }, [])

  const goToBatchesFromStudentSetupPopup = useCallback(() => {
    setIsStudentSetupRequiredOpen(false)
    goToBranchSection('batches')
  }, [goToBranchSection])

  const openViewStudentForm = async (stu) => {
    setStudentFormMode('view')
    studentEditDueDatesRef.current = null
    setStudentCourseSearch(String(stu?.courseName || stu?.courseId || '').trim())
    setStudentCourseSearchFocused(false)
    setStudentSelectedCourseIds(stu?.courseId ? [String(stu.courseId)] : [])
    setStudentCourseDrafts({})
    setStudentArrangementType(stu?.arrangementType || (stu?.courseId ? 'SINGLE' : 'SINGLE'))
    setStudentCommonDiscount({ type: 'FIXED', value: '' })
    setStudentFirstCourseId(stu?.firstCourseId || stu?.courseId || '')
    setStudentCombinedPaymentPlanId(stu?.paymentPlanId || '')
    setStudentCombinedPaymentPlan(stu?.paymentPlan || '')
    setStudentFormError('')
    setIsStudentSaving(false)
    setStudentFormStep(1)
    setStudentInstallmentDatesCustomized(false)
    studentFeePreviewKeyRef.current = ''
    const nextStudentForm = await resolveStudentLocationForm({
      ...buildStudentFormFromRecord(stu),
      ...resolveStudentBatchDisplay(stu, branchBatchGroups),
    })
    setStudentForm(nextStudentForm)
    setStudentFormTouched({})
    setIsStudentFormOpen(true)
  }

  const openEditStudentForm = async (stu) => {
    setStudentFormMode('edit')
    const enrollmentRecords = getStudentEnrollmentRecords(stu).sort((left, right) => (
      Number(left.sequenceOrder || 1) - Number(right.sequenceOrder || 1)
    ))
    const selectedCourseIds = enrollmentRecords.map((enrollment) => String(enrollment.courseId))
    const arrangementType = String(
      stu?.arrangementType || enrollmentRecords.find((enrollment) => enrollment.arrangementType)?.arrangementType
        || (selectedCourseIds.length > 1 ? 'PARALLEL' : 'SINGLE'),
    ).toUpperCase()
    const firstEnrollment = enrollmentRecords.find((enrollment) => Number(enrollment.sequenceOrder) === 1)
    const firstCourseId = String(
      stu?.firstCourseId || firstEnrollment?.courseId || stu?.courseId || selectedCourseIds[0] || '',
    )
    const activeEnrollment = arrangementType === 'SEQUENTIAL'
      ? enrollmentRecords.find((enrollment) => String(enrollment.courseId) === firstCourseId) || firstEnrollment
      : enrollmentRecords.find((enrollment) => String(enrollment.courseId) === String(stu?.courseId || '')) || enrollmentRecords[0]
    const activeCourseDraft = buildStudentCourseDraftFromEnrollment(activeEnrollment || {})
    const studentFormRecord = {
      ...stu,
      ...activeCourseDraft,
      courseId: activeCourseDraft.courseId || stu?.courseId || '',
      courseName: activeCourseDraft.courseName || stu?.courseName || '',
      courseMode: activeCourseDraft.courseMode || stu?.courseMode || '',
      classSchedule: activeCourseDraft.classSchedule || stu?.classSchedule || '',
      courseStartDate: activeCourseDraft.courseStartDate || stu?.courseStartDate || '',
      courseEndDate: activeCourseDraft.courseEndDate || stu?.courseEndDate || '',
      courseAmount: activeCourseDraft.courseAmount || stu?.courseAmount || '',
    }
    const secondaryDrafts = Object.fromEntries(enrollmentRecords
      .filter((enrollment) => String(enrollment.courseId) !== String(activeCourseDraft.courseId))
      .map((enrollment) => [String(enrollment.courseId), buildStudentCourseDraftFromEnrollment(enrollment)]))
    const activeCourse = studentCourseOptions.find((course) => String(course.id) === String(activeCourseDraft.courseId))
    setStudentCourseSearch(String(activeCourse?.name || activeCourseDraft.courseName || activeCourseDraft.courseId || '').trim())
    setStudentCourseSearchFocused(false)
    setStudentSelectedCourseIds(selectedCourseIds)
    setStudentCourseDrafts(secondaryDrafts)
    setStudentArrangementType(arrangementType)
    const discountTypes = enrollmentRecords.map((item) => String(item.discountType || 'FIXED').toUpperCase())
    const commonDiscountType = discountTypes.length && discountTypes.every((type) => type === discountTypes[0])
      ? discountTypes[0]
      : 'FIXED'
    const commonDiscountValue = enrollmentRecords.reduce((sum, item) => sum + (Number(item.discountValue) || 0), 0)
    setStudentCommonDiscount({ type: commonDiscountType, value: enrollmentRecords.length > 1 ? String(commonDiscountValue) : '' })
    setStudentFirstCourseId(firstCourseId)
    setStudentCombinedPaymentPlanId(stu?.paymentPlanId || '')
    setStudentCombinedPaymentPlan(stu?.paymentPlan || '')
    setStudentFormError('')
    setIsStudentSaving(false)
    setStudentFormStep(1)
    const nextStudentForm = await resolveStudentLocationForm({
      ...buildStudentFormFromRecord(studentFormRecord),
      ...resolveStudentBatchDisplay(studentFormRecord, branchBatchGroups),
    })
    const savedDueDates = (Array.isArray(nextStudentForm.installmentSchedule)
      ? nextStudentForm.installmentSchedule
      : [])
      .map((installment) => String(installment?.dueDate || installment?.date || '').trim())

    studentEditDueDatesRef.current = {
      recordId: String(nextStudentForm.recordId || '').trim(),
      admissionDate: nextStudentForm.admissionDate || '',
      dueDates: savedDueDates,
    }
    setStudentInstallmentDatesCustomized(false)
    setStudentInstallmentDueDates(savedDueDates)
    setStudentForm(nextStudentForm)
    setStudentFormTouched({})
    setIsStudentFormOpen(true)
  }

  useEffect(() => {
    const requestedId = String(initialStudentEditId || '').trim().toLowerCase()
    if (!embeddedMode || !requestedId || initialStudentEditOpenedRef.current === requestedId || !branchStudents.length) return
    const target = branchStudents.find((student) => (
      [student?.studentId, student?.studentCode, student?.id, student?._id]
        .some((value) => String(value || '').trim().toLowerCase() === requestedId)
    ))
    if (!target) return
    initialStudentEditOpenedRef.current = requestedId
    void openEditStudentForm(target)
  }, [branchStudents, embeddedMode, initialStudentEditId])

  const handleStudentFormSubmit = async (e) => {
    e?.preventDefault()
    if (studentFormMode === 'view') return
    if (studentFormStep !== 3) return
    if (isStudentSaving) return
    setStudentFormError('')

    // Touch all fields
    const allTouched = {}
    Object.keys(studentFormValidationErrors).forEach((k) => { allTouched[k] = true })
    STUDENT_FORM_STEP_ONE_FIELDS.forEach((field) => {
      allTouched[field] = true
    })
    STUDENT_FORM_STEP_TWO_FIELDS.forEach((field) => {
      allTouched[field] = true
    })
    STUDENT_FORM_STEP_THREE_FIELDS.forEach((field) => {
      allTouched[field] = true
    })
    if (studentForm.currentStatus === 'Employee') allTouched.designation = true
    if (studentForm.passedOutYear === 'Custom') allTouched.passedOutYearCustom = true
    if (studentForm.source === 'Others') allTouched.sourceOther = true
    setStudentFormTouched(allTouched)

    const isMultiCourseSubmission = studentSelectedCourseIds.length >= 2
    const blockingValidationErrors = Object.keys(studentFormValidationErrors).filter((field) => (
      !isMultiCourseSubmission || !STUDENT_FORM_STEP_THREE_FIELDS.includes(field)
    ))
    if (blockingValidationErrors.length > 0) {
      setStudentFormError('Please complete the required fields before submitting.')
      return
    }

    const originalStudentId = String(studentForm.originalStudentId || studentForm.studentId || '').trim()
    const resolvedStudentId = studentFormMode === 'edit'
      ? originalStudentId
      : buildStudentIdFromSuffix(studentForm.studentIdSuffix)
    const selectedCourse = studentCourseOptions.find((course) => String(course.id || '').trim() === String(studentForm.courseId || '').trim()) || null
    const selectedBatch = selectedStudentBatchOption
    const resolvedCourseAmount = String(studentForm.totalCourseAmount || selectedCourse?.amount || studentForm.courseAmount || '').trim()
    const activeDiscountSummary = getAllocatedStudentDiscount(
      studentForm.courseId,
      { ...studentForm, totalCourseAmount: resolvedCourseAmount },
      studentSelectedCourseIds.length ? studentSelectedCourseIds : [String(studentForm.courseId || '').trim()].filter(Boolean),
      studentArrangementType,
      studentCommonDiscount,
      selectedCourse?.amount || 0,
    )
    const resolvedFinalAmount = String(activeDiscountSummary.finalCourseAmount).trim()
    const selectedEnrollmentIds = studentSelectedCourseIds.length
      ? studentSelectedCourseIds
      : [String(studentForm.courseId || '').trim()].filter(Boolean)
    const enrollmentOrder = studentArrangementType === 'SEQUENTIAL' && studentFirstCourseId
      ? [studentFirstCourseId, ...selectedEnrollmentIds.filter((courseId) => String(courseId) !== String(studentFirstCourseId))]
      : selectedEnrollmentIds

    if (isMultiCourseSubmission && !['PARALLEL', 'SEQUENTIAL'].includes(studentArrangementType)) {
      setStudentFormError('Select Parallel or Sequential course arrangement.')
      return
    }

    const activeEnrollment = {
      ...studentForm,
      courseId: selectedCourse?.id || studentForm.courseId,
      courseName: selectedCourse?.name || studentForm.courseName,
      batchId: selectedBatch?.batchId || studentForm.batchId,
      batchName: selectedBatch?.batchName || studentForm.batchName,
      batchTiming: selectedBatch?.batchTiming || studentForm.batchTiming,
      facultyId: selectedBatch?.facultyId || studentForm.facultyId,
      facultyName: selectedBatch?.facultyName || studentForm.facultyName,
      courseEndDate: studentForm.courseEndDate || selectedBatch?.courseEndDate || '',
      weekType: String(selectedBatch?.weekType || studentForm.classSchedule || '').trim().toUpperCase(),
      courseMode: String(studentForm.courseMode || '').trim(),
      totalCourseAmount: resolvedCourseAmount,
      totalAmount: resolvedFinalAmount,
      afterDiscount: resolvedFinalAmount,
      discountType: activeDiscountSummary.discountType,
      discountValue: activeDiscountSummary.discountValue,
      discountAmount: String(activeDiscountSummary.discountAmount),
      finalCourseAmount: resolvedFinalAmount,
      arrangementType: studentSelectedCourseIds.length > 1 ? studentArrangementType : 'SINGLE',
      sequenceOrder: Math.max(1, enrollmentOrder.indexOf(String(studentForm.courseId)) + 1),
      status: studentArrangementType === 'SEQUENTIAL' && String(studentForm.courseId) !== String(studentFirstCourseId) ? 'PENDING' : 'ACTIVE',
      installmentSchedule: studentInstallmentSchedule,
    }
    const courseEnrollments = enrollmentOrder.map((courseId) => {
      const enrollment = String(courseId) === String(studentForm.courseId)
        ? activeEnrollment
        : (studentCourseDrafts[courseId] || getStudentCourseDraft(courseId))
      const course = studentCourseOptions.find((item) => String(item.id) === String(courseId))
      const draft = String(courseId) === String(studentForm.courseId) ? studentForm : enrollment
      const discountSummary = getAllocatedStudentDiscount(
        courseId,
        { ...draft, totalCourseAmount: enrollment.totalCourseAmount || enrollment.courseAmount || course?.amount },
        enrollmentOrder,
        studentArrangementType,
        studentCommonDiscount,
        course?.amount || 0,
      )
      const batch = getStudentCourseBatchOptions(draft).find((item) => String(item.batchId) === String(draft.batchId))
      const calculatedEndDate = calculateBatchCourseEndDate(
        draft.courseStartDate,
        String(batch?.weekType || draft.classSchedule || '').trim().toUpperCase(),
        String(batch?.mode || draft.courseMode || '').trim().toUpperCase(),
        course?.hours || course?.duration,
        batch,
        instituteLeaves,
      ) || batch?.courseEndDate || enrollment.courseEndDate || ''
      const hasActivatedSequentialEnrollment = String(enrollment.status || '').toUpperCase() === 'ACTIVE'
      const isUpcomingSequentialCourse = studentArrangementType === 'SEQUENTIAL'
        && String(courseId) !== String(studentFirstCourseId)
        && !hasActivatedSequentialEnrollment
      return {
        ...enrollment,
        courseName: enrollment.courseName || course?.name || '',
        courseAmount: enrollment.courseAmount || course?.amount || '',
        totalCourseAmount: enrollment.totalCourseAmount || enrollment.courseAmount || course?.amount || '',
        discountType: discountSummary.discountType,
        discountValue: discountSummary.discountValue,
        discountAmount: String(discountSummary.discountAmount),
        finalCourseAmount: String(discountSummary.finalCourseAmount),
        totalAmount: String(discountSummary.finalCourseAmount),
        afterDiscount: String(discountSummary.finalCourseAmount),
        sequenceOrder: Math.max(1, enrollmentOrder.indexOf(String(courseId)) + 1),
              status: isUpcomingSequentialCourse ? 'PENDING' : (enrollment.status || 'ACTIVE'),
        ...(isUpcomingSequentialCourse ? {
          facultyId: '',
          facultyName: '',
          batchId: '',
          batchName: '',
          batchTiming: '',
          classSchedule: '',
          weekType: '',
          courseMode: '',
          courseStartDate: '',
          courseEndDate: '',
        } : { courseEndDate: calculatedEndDate || '' }),
      }
    }).filter((enrollment) => String(enrollment.courseId || '').trim()).map((enrollment) => (
      studentSelectedCourseIds.length >= 2
        ? (studentArrangementType === 'SEQUENTIAL' && String(enrollment.courseId) !== String(studentFirstCourseId)
          ? (String(enrollment.status || '').toUpperCase() === 'PENDING'
            ? { ...enrollment, paymentPlanId: '', paymentPlan: '' }
            : enrollment)
          : { ...enrollment, paymentPlanId: studentCombinedPaymentPlanId, paymentPlan: studentCombinedPaymentPlan })
        : enrollment
    ))

    if (
      selectedBatch &&
      selectedBatch.isFull &&
      !(studentFormMode === 'edit' && currentStudentSeatKeys.length)
    ) {
      setStudentFormError('No seats available for the selected batch.')
      return
    }

    const duplicateStudent = branchStudents.find((student) => {
      const currentStudentId = String(student.studentId || '').trim()
      return currentStudentId === resolvedStudentId && currentStudentId !== originalStudentId
    })

    if (duplicateStudent) {
      setStudentFormError('Student ID already exists in this branch.')
      return
    }

    if (studentSelectedCourseIds.length >= 2 && !String(studentCombinedPaymentPlanId || '').trim()) {
      setStudentFormError('Select one payment plan for all selected courses.')
      return
    }

    const invalidDiscountEnrollment = courseEnrollments.find((enrollment) => {
      const summary = getStudentDiscountSummary(enrollment, 0)
      return Boolean(summary.error)
    })
    if (invalidDiscountEnrollment) {
      setStudentFormError(`${invalidDiscountEnrollment.courseName || 'Course'}: invalid discount. ${getStudentDiscountSummary(invalidDiscountEnrollment, 0).error}`)
      return
    }

    const incompleteEnrollment = courseEnrollments.find((enrollment) => (
      !(studentArrangementType === 'SEQUENTIAL' && String(enrollment.courseId) !== String(studentFirstCourseId)) && (
      !String(enrollment.batchId || '').trim() ||
      !String(enrollment.batchTiming || '').trim() ||
      !String(enrollment.classSchedule || enrollment.scheduleType || '').trim() ||
      !String(enrollment.courseStartDate || enrollment.startDate || '').trim() ||
      !String(enrollment.courseMode || enrollment.mode || '').trim() ||
      !(Number(String(enrollment.totalCourseAmount || enrollment.courseAmount || 0).replace(/,/g, '')) > 0) ||
      !String(enrollment.paymentPlanId || '').trim())
    ))
    if (incompleteEnrollment) {
      setStudentFormError(`Complete the batch, schedule, mode, dates, amount and payment plan for ${incompleteEnrollment.courseName || 'every selected course'}.`)
      return
    }

    const record = {
      ...studentForm,
      studentId: resolvedStudentId,
      _originalStudentId: originalStudentId,
      _recordId: String(studentForm.recordId || '').trim(),
      branchId,
      branchCode,
      currentStatus: String(studentForm.currentStatus || '').trim(),
      customCurrentStatus: String(studentForm.customCurrentStatus || '').trim(),
      passedOutYear: studentForm.passedOutYear === 'Custom' ? studentForm.passedOutYearCustom : studentForm.passedOutYear,
      yearOfPassing: studentForm.passedOutYear === 'Custom' ? studentForm.passedOutYearCustom : studentForm.passedOutYear,
      source: studentForm.source === 'Others' ? studentForm.sourceOther : studentForm.source,
      ...(admissionOnlyMode && admissionLead ? { sourceLeadId: admissionLead.id, admissionSource: 'SALES_CRM' } : {}),
      courseId: selectedCourse?.id || String(studentForm.courseId || '').trim(),
      courseName: selectedCourse?.name || String(studentForm.courseName || '').trim(),
      batchId: selectedBatch?.batchId || String(studentForm.batchId || '').trim(),
      batchName: selectedBatch?.batchName || String(studentForm.batchName || '').trim(),
      batchTiming: selectedBatch?.batchTiming || String(studentForm.batchTiming || '').trim(),
      classSchedule: String(studentForm.classSchedule || '').trim(),
      courseStartDate: String(studentForm.courseStartDate || '').trim(),
      courseEndDate: String(studentForm.courseEndDate || selectedBatch?.courseEndDate || '').trim(),
      weekType: String(selectedBatch?.weekType || studentForm.classSchedule || '').trim().toUpperCase(),
      courseDuration: String(selectedCourse?.duration || studentForm.courseDuration || studentForm.duration || '').trim(),
      courseSchedule: String(studentForm.classSchedule || '').trim(),
      facultyId: selectedBatch?.facultyId || String(studentForm.facultyId || '').trim(),
      facultyName: selectedBatch?.facultyName || String(studentForm.facultyName || '').trim(),
      facultyEmail: selectedBatch?.facultyEmail || String(studentForm.facultyEmail || '').trim(),
      facultyPhone: selectedBatch?.facultyPhone || String(studentForm.facultyPhone || '').trim(),
      courseAmount: resolvedCourseAmount,
      totalAmount: resolvedFinalAmount,
      actualFees: String(selectedCourse?.actualFees ?? '').trim(),
      registrationFees: String(selectedCourse?.registrationFees ?? '').trim(),
      discount: String(studentForm.studentDiscountAmount || selectedCourse?.discount || '').trim(),
      studentDiscountAmount: String(studentForm.studentDiscountAmount || '').trim(),
      discountType: activeDiscountSummary.discountType,
      discountValue: activeDiscountSummary.discountValue,
      discountAmount: String(activeDiscountSummary.discountAmount),
      finalCourseAmount: resolvedFinalAmount,
      afterDiscount: resolvedFinalAmount,
      courseMode: String(studentForm.courseMode || '').trim(),
      mode: String(selectedBatch?.mode || studentForm.courseMode || '').trim().toUpperCase(),
      paymentMode: studentForm.paymentMode || 'Installment',
      feeScheduleMode: 'BEFORE_70_PERCENT',
      feeFirstPaymentDate: studentForm.feeFirstPaymentDate || studentForm.admissionDate || '',
      courseProgress: 0,
      progress: 0,
      installmentSchedule: studentInstallmentSchedule,
      preserveInstallmentDates: studentInstallmentDatesCustomized,
      courseEnrollments,
      courses: courseEnrollments,
      arrangementType: studentSelectedCourseIds.length > 1 ? studentArrangementType : 'SINGLE',
      firstCourseId: studentSelectedCourseIds.length > 1 && studentArrangementType === 'SEQUENTIAL' ? studentFirstCourseId : '',
      paymentPlanId: studentSelectedCourseIds.length >= 2 ? studentCombinedPaymentPlanId : studentForm.paymentPlanId,
      paymentPlan: studentSelectedCourseIds.length >= 2 ? studentCombinedPaymentPlan : studentForm.paymentPlan,
    }

    delete record.studentIdSuffix
    delete record.originalStudentId
    delete record.recordId
    delete record.batchSelectionKey

    setIsStudentSaving(true)
    try {
      const savedRecord = await saveBranchStudent(record)
      if (!admissionOnlyMode) await reloadBranchStudents()
      setIsStudentFormOpen(false)

      if (admissionOnlyMode && studentFormMode === 'add') {
        onAdmissionComplete?.(savedRecord || record)
        return
      }

      if (studentFormMode === 'edit' && ((embeddedMode && onEmbeddedStudentSaved) || (initialStudentEditId && onInitialStudentEditSaved))) {
        setStudentSuccessPopup({
          title: 'Student Updated',
          message: 'Student updated successfully.',
          returnToSuperAdmin: true,
          savedRecord: savedRecord || record,
        })
        return
      }

      if (studentFormMode === 'add') {
        setStudentSuccessPopup({ title: 'Student Added', message: 'Student added successfully.' })
      } else {
        setStudentSuccessPopup({ title: 'Student Updated', message: 'Student updated successfully.' })
      }
    } catch (error) {
      console.error('Failed to save branch student:', error)
      const backendMessage = apiErrorMessage(error, 'Unable to save student. Please try again.')
      const conflictMessage = error?.status === 409
        ? backendMessage
        : null
      setStudentFormError(conflictMessage || backendMessage)
    } finally {
      setIsStudentSaving(false)
    }
  }

  const acknowledgeStudentSuccess = () => {
    const popup = studentSuccessPopup
    setStudentSuccessPopup(null)
    if (!popup?.returnToSuperAdmin) return
    if (embeddedMode && onEmbeddedStudentSaved) onEmbeddedStudentSaved(popup.savedRecord)
    else onInitialStudentEditSaved?.(popup.savedRecord)
  }

  const handleStudentDeleteConfirm = async () => {
    if (!studentDeleteTarget) return
    try {
      setIsStudentDeleting(true)
      await removeBranchStudent(studentDeleteTarget, branchStudentScope)
      const deletedStudentId = String(studentDeleteTarget.studentId || '').trim()
      const deletedRecordId = String(
        studentDeleteTarget.id ||
        studentDeleteTarget._id ||
        studentDeleteTarget.recordId ||
        studentDeleteTarget._recordId ||
        ''
      ).trim()

      setBranchStudents((current) =>
        current.filter((student) => {
          const currentStudentId = String(student.studentId || '').trim()
          const currentRecordId = String(student.id || student._id || student.recordId || student._recordId || '').trim()

          if (deletedStudentId && currentStudentId === deletedStudentId) return false
          if (deletedStudentId && currentRecordId === deletedStudentId) return false
          if (deletedRecordId && currentStudentId === deletedRecordId) return false
          if (deletedRecordId && currentRecordId === deletedRecordId) return false
          return true
        }),
      )

      const nextStudents = loadBranchStudents(branchStudentScope)
      setBranchStudents(nextStudents)
      setStudentDeleteTarget(null)
      setStudentSuccessPopup({ title: 'Student Deleted', message: 'Student deleted successfully.' })
      // Adjust page if needed
      const nextCount = nextStudents.length
      const nextPages = Math.max(1, Math.ceil(nextCount / BRANCH_STUDENTS_PER_PAGE))
      setStudentPage((c) => Math.min(c, nextPages))
    } catch (error) {
      console.error('Failed to delete branch student:', error)
      setStudentDeleteTarget(null)
      setStudentSuccessPopup({
        title: 'Delete Failed',
        message: 'Unable to delete student. Please try again.',
      })
    } finally {
      setIsStudentDeleting(false)
    }
  }

  const drawerPaymentSummary = viewStudentDrawer
    ? computeBranchStudentPaymentSummary(viewStudentDrawer)
    : null
  const drawerPaymentHistory = viewStudentDrawer
    ? allPaymentHistoryRecords.filter((record) =>
        getBranchStudentLookupKeys(viewStudentDrawer).some((key) =>
          getBranchStudentLookupKeys({ studentId: record.studentId }).includes(key),
        ),
      )
    : []
  const drawerPaymentProgress = Math.min(
    100,
    Math.max(
      0,
      drawerPaymentSummary?.totalFee
        ? ((drawerPaymentSummary.paidAmount || 0) / drawerPaymentSummary.totalFee) * 100
        : 0,
    ),
  )

  const isInactiveBranch = String(branchProfile?.status || '').trim().toLowerCase() === 'inactive'
  const handleInactiveBranchActionClick = useCallback((event) => {
    if (!isInactiveBranch) return

    const button = event.target.closest?.('button, [role="button"]')
    if (!button || button.closest('[role="dialog"]')) return

    const label = `${button.textContent || ''} ${button.getAttribute('aria-label') || ''} ${button.getAttribute('title') || ''}`
      .trim()
      .toLowerCase()
    const isWriteAction = /\b(add|create|edit|delete|save|update|submit|assign|approve|reject|resolve|record payment|resend)\b/.test(label)
    if (!isWriteAction) return

    event.preventDefault()
    event.stopPropagation()
    event.nativeEvent?.stopImmediatePropagation?.()
    setInactiveBranchActionPopup(true)
  }, [isInactiveBranch])

  const renderSidebar = () => (
    <aside className={`super-admin-sidebar ${isMobileSidebarOpen ? 'is-open' : ''}`.trim()} aria-label="Branch navigation">
      <div className="super-admin-sidebar-brand">
        <img className="super-admin-sidebar-brand-logo" src="/logo1.png" alt="CISPRO logo" />
        <button
          type="button"
          className="super-admin-sidebar-close branch-dashboard-sidebar-close"
          aria-label="Close navigation menu"
          onClick={() => setIsMobileSidebarOpen(false)}
        >
          <X size={18} strokeWidth={2.6} aria-hidden="true" focusable="false" />
        </button>
        <button
          type="button"
          className="branch-dashboard-sidebar-toggle"
          onClick={() => {
            cancelSidebarFlyoutClose()
            setOpenSidebarFlyout('')
            setIsSidebarCollapsed((current) => !current)
          }}
          aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          data-tooltip={isSidebarCollapsed ? 'Expand menu' : 'Collapse menu'}
        >
          {isSidebarCollapsed ? (
            <PanelLeftOpen className="branch-dashboard-sidebar-toggle-icon" size={20} strokeWidth={2.35} />
          ) : (
            <PanelLeftClose className="branch-dashboard-sidebar-toggle-icon" size={20} strokeWidth={2.35} />
          )}
        </button>
      </div>

      <nav className="super-admin-sidebar-nav">
        {[
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'sales-crm', label: 'Sales & CRM', icon: BriefcaseBusiness, children: [
            ...(hasLeadManagementAccess ? [
              { id: 'lead-management', label: 'Lead Management', icon: BriefcaseBusiness },
            ] : []),
            { id: 'admissions', label: 'Admission', icon: GraduationCap },
            { id: 'sales-crm-reports', label: 'Lead Monthly Report', icon: FileText },
            { id: 'sales-admin-directory', label: 'Assigned Sales Admins', icon: BriefcaseBusiness },
          ] },
          { id: 'faculty', label: 'User & Role Management', icon: Shield, children: [
            { id: 'faculty', label: 'Faculty Management', icon: UserRound },
            { id: 'sales-admin', label: 'Sales Admin', icon: BriefcaseBusiness },
          ] },
          { id: 'payments', label: 'Fee & Accounts Management', icon: Wallet },
          { id: 'academic', label: 'Academic Operation', icon: LayoutGrid, children: [
            { id: 'installments', label: 'Installment Templates', icon: Wallet },
            { id: 'courses', label: 'Course Management', icon: BookOpen },
            { id: 'batches', label: 'Batch Management', icon: Layers3 },
            { id: 'faculty-skills', label: 'Faculty Skills Upgrade', icon: GraduationCap },
            { id: 'exams-results', label: 'Exams and Result', icon: FileText, children: [
              { id: 'exams-results', label: 'Syllabus Test', icon: FileText },
              { id: 'academic-tests', label: 'Academic Test', icon: FileText, children: [
                { id: 'academic-test-reports', label: 'Report', icon: FileText },
              ] },
            ] },
          ] },
          { id: 'student-management', label: 'Student Management', icon: Users, children: [
            { id: 'students', label: 'Student Management', icon: Users },
            { id: 'completed-students', label: 'Completed Students', icon: CheckCircle2 },
          ] },
          { id: 'leave-management', label: 'Leave Management', icon: CalendarDays, children: [
            { id: 'institute-leave', label: 'Institute Leave', icon: CalendarDays },
            { id: 'faculty-leave', label: 'Faculty Leave', icon: CalendarDays },
            { id: 'sales-admin-leave-requests', label: 'Sales Admin Leave Requests', icon: BriefcaseBusiness },
            { id: 'progress-notifications', label: 'Progress Alerts', icon: Bell },
            { id: 'faculty-edit-requests', label: 'Faculty Edit Requests', icon: FileText },
            { id: 'discontinuations', label: 'Discontinuation', icon: PhoneCall },
          ] },
          { id: 'branch-reports', label: 'Reports & Analytics', icon: BarChart3 },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'helpdesk', label: 'Helpdesk & Support', icon: Headset, children: [] },
          { id: 'settings', label: 'Settings', icon: Settings },
          { id: 'profile', label: 'Profile', icon: CircleUserRound },
        ].map((item) => {
          const Icon = item.icon
          const child = item.child
          const children = item.children || (child ? [child] : [])
          const hasActiveEntry = (entry) => sidebarActiveSection === entry.id || (entry.id === 'courses' && sidebarActiveSection === 'course-import') || (entry.children || []).some(hasActiveEntry)
          const isChildActive = children.some(hasActiveEntry)
          const isActive = sidebarActiveSection === item.id || isChildActive
          const isExpanded = Boolean(expandedSidebarGroups[item.id])
          const isFlyoutOpen = isSidebarFlyoutMode && children.length > 0 && openSidebarFlyout === item.id
          const renderNestedEntries = (entries, mode = 'inline') => entries.map((entry) => {
            const ChildIcon = entry.icon
            const entryHasChildren = Array.isArray(entry.children) && entry.children.length > 0
            if (entryHasChildren) {
              const isNestedExpanded = Boolean(expandedSidebarNestedGroups[entry.id])
              return (
                <div key={entry.id} className={`branch-sidebar-nested-group ${mode === 'flyout' ? 'is-flyout' : ''}`.trim()}>
                  <button
                    type="button"
                    className={`super-admin-sidebar-subitem branch-sidebar-nested-heading ${hasActiveEntry(entry) ? 'is-active' : ''}`.trim()}
                    aria-expanded={isNestedExpanded}
                    onClick={() => {
                      setExpandedSidebarNestedGroups((current) => ({ ...current, [entry.id]: !current[entry.id] }))
                      if (entry.id === 'academic-tests') goToBranchSection('academic-tests')
                      if (entry.id === 'sales-crm') goToBranchSection('sales-crm')
                      if (entry.id === 'lead-management') goToBranchSection('lead-management')
                    }}
                  >
                    <span className="super-admin-sidebar-subitem-icon" aria-hidden="true"><ChildIcon size={15} strokeWidth={2.1} /></span>
                    <span>{entry.label}</span>
                    {entry.id === 'discontinuations' && unreadDiscontinuationNotificationCount > 0 ? (
                      <span
                        className="branch-sidebar-notification-dot"
                        aria-label={`${unreadDiscontinuationNotificationCount} unread discontinuation notification${unreadDiscontinuationNotificationCount === 1 ? '' : 's'}`}
                      />
                    ) : null}
                    <ChevronDown className={isNestedExpanded ? 'is-expanded' : ''} size={14} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                  {isNestedExpanded ? (
                    <div className="branch-sidebar-nested-items">
                      {renderNestedEntries(entry.children, mode)}
                    </div>
                  ) : null}
                </div>
              )
            }
            return (
              <button
                key={entry.id}
                type="button"
                role={mode === 'flyout' ? 'menuitem' : undefined}
                className={`super-admin-sidebar-subitem ${entry.id === 'sales-admin-leave-requests' ? 'branch-sales-admin-leave-request-subitem' : ''} ${(sidebarActiveSection === entry.id || (entry.id === 'courses' && sidebarActiveSection === 'course-import') || (entry.id === 'academic-test-reports' && sidebarActiveSection === 'academic-tests' && new URLSearchParams(location.search).get('view') === 'reports')) ? 'is-active' : ''}`.trim()}
                onClick={() => {
                  if (mode === 'flyout') {
                    cancelSidebarFlyoutClose()
                    setOpenSidebarFlyout('')
                  }
                  goToBranchSection(entry.id === 'academic-test-reports' ? 'academic-tests' : entry.id, entry.id === 'academic-test-reports' ? { view: 'reports' } : undefined)
                }}
              >
                <span className="super-admin-sidebar-subitem-icon" aria-hidden="true"><ChildIcon size={15} strokeWidth={2.1} /></span>
                <span>{entry.label}</span>
              </button>
            )
          })

          return (
            <div
              key={item.id}
              className={`super-admin-sidebar-group branch-dashboard-sidebar-group ${isFlyoutOpen ? 'has-open-flyout' : ''}`.trim()}
              onMouseEnter={() => {
                if (!isSidebarFlyoutMode || !children.length) return
                cancelSidebarFlyoutClose()
                setOpenSidebarFlyout(item.id)
              }}
              onFocus={() => {
                if (!isSidebarFlyoutMode || !children.length) return
                cancelSidebarFlyoutClose()
                setOpenSidebarFlyout(item.id)
              }}
              onMouseLeave={() => {
                if (!isSidebarFlyoutMode || !children.length) return
                scheduleSidebarFlyoutClose()
              }}
            >
              <button
                type="button"
                className={`super-admin-sidebar-item ${item.id === 'leave-management' ? 'branch-leave-management-sidebar-item' : ''} ${children.length ? 'has-submenu' : ''} ${isActive ? 'is-active' : ''}`.trim()}
                data-tooltip={item.label}
                onClick={() => {
                  if (children.length) {
                    if (isSidebarFlyoutMode) {
                      cancelSidebarFlyoutClose()
                      setOpenSidebarFlyout((current) => current === item.id ? '' : item.id)
                      setExpandedSidebarGroups((current) => ({ ...current, [item.id]: true }))
                      // Preserve parent navigation for single-child groups.
                      if (item.children) return
                      goToBranchSection(item.id)
                      return
                    }
                    setExpandedSidebarGroups((current) => ({ ...current, [item.id]: !current[item.id] }))
                    if (item.children) return
                  }
                  goToBranchSection(item.id)
                }}
                aria-expanded={children.length ? (isExpanded || isFlyoutOpen) : undefined}
              >
                <span className="super-admin-sidebar-icon" aria-hidden="true">
                  <Icon size={18} strokeWidth={2.15} />
                </span>
                <span>{item.label}</span>
                {children.length ? (
                  <ChevronDown className={isExpanded ? 'is-expanded' : ''} size={16} strokeWidth={2.2} aria-hidden="true" />
                ) : null}
              </button>
              {children.length && isExpanded ? (
                <div className="super-admin-sidebar-submenu">
                  {renderNestedEntries(children)}
                </div>
              ) : null}
              {isSidebarFlyoutMode && children.length ? (
                <div
                  className="branch-dashboard-sidebar-flyout"
                  role="menu"
                  aria-label={`${item.label} submenu`}
                  onMouseEnter={cancelSidebarFlyoutClose}
                  onMouseLeave={scheduleSidebarFlyoutClose}
                >
                  <div className="branch-dashboard-sidebar-flyout-title">{item.label}</div>
                  <div className="branch-dashboard-sidebar-flyout-items">
                    {renderNestedEntries(children, 'flyout')}
                  </div>
                </div>
              ) : null}
            </div>
          )
        })}
      </nav>

      <div className="super-admin-sidebar-footer">
        <div className="super-admin-sidebar-profile-card">
          <SidebarUserAvatar />

          <div className="super-admin-sidebar-profile-copy">
            <strong>{branchTitle}</strong>
          </div>

          <button
            type="button"
            className="super-admin-sidebar-logout-button"
            onClick={openLogoutConfirm}
            aria-label="Logout"
          >
            <LogOut size={22} strokeWidth={2.15} />
          </button>
        </div>
      </div>
    </aside>
  )

  const renderTopbar = () => (
    <header className="super-admin-topbar">
      <div className="branch-dashboard-topbar-row">
        <div className="branch-dashboard-topbar-title">
          <button
            type="button"
            className={`branch-dashboard-mobile-menu ${isSidebarCollapsed ? 'is-desktop-expand-toggle' : ''}`.trim()}
            aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Open navigation menu'}
            onClick={() => isSidebarCollapsed ? setIsSidebarCollapsed(false) : setIsMobileSidebarOpen(true)}
          >
            {isSidebarCollapsed ? <PanelLeftOpen size={18} strokeWidth={2.3} /> : <Menu size={20} strokeWidth={2.2} />}
          </button>
          <h1>{activeSection === 'course-import' ? 'Course Management' : 'Branch Dashboard'}</h1>
        </div>
        <div className="super-admin-topbar-right">
        <>
          <UploadProgressIndicator />
          {isBranchAdminWorkLogEnabled || isBranchAdminReadOnlyWorkLogView ? (
            <BranchAdminAttendanceFlow
              ref={branchAttendanceRef}
              profileName={branchAdminDisplay}
              branchId={branchProfile?.branchId || branchData?.branchId || ''}
              userId={branchData?.adminUserId || ''}
              initialStatus={branchData?.branchAdminAttendance || null}
              readOnly={isBranchAdminReadOnlyWorkLogView}
              onStatusChange={setBranchWorkLogStatus}
            />
          ) : null}
          <div ref={notificationMenuRef} className="notification-menu branch-dashboard-notification-menu">
            <button
              type="button"
              className="icon-chip notification-chip branch-dashboard-notification-button"
              aria-label="Notifications"
              aria-haspopup="menu"
              aria-expanded={isNotificationMenuOpen}
              onClick={() => {
                // Fetch before opening so a faculty save is visible immediately.
                void loadBranchNotifications({ force: true })
                setIsNotificationMenuOpen((current) => !current)
              }}
            >
              <Bell size={20} strokeWidth={2.2} aria-hidden="true" focusable="false" />
              {branchUnreadNotificationCount > 0 ? <b>{branchUnreadNotificationCount}</b> : null}
            </button>

            {isNotificationMenuOpen && !isProfileMenuOpen && typeof document !== 'undefined' ? createPortal(
              <div ref={notificationDropdownRef} className="notification-dropdown" role="menu" aria-label="Notifications">
                <div className="notification-dropdown-head">
                  <strong>Notifications</strong>
                  <div className="notification-dropdown-head-actions">
                    <button type="button" className="notification-mark-read" onClick={markAllBranchNotificationsAsRead} disabled={isMarkingBranchNotifications || !branchUnreadNotificationCount}>
                      {isMarkingBranchNotifications ? 'Marking...' : 'Mark all as read'}
                    </button>
                    <button
                      type="button"
                      className="notification-dropdown-close"
                      aria-label="Close notifications"
                      onClick={() => setIsNotificationMenuOpen(false)}
                    >
                      <X size={16} strokeWidth={2.4} aria-hidden="true" focusable="false" />
                    </button>
                  </div>
                </div>

                <div className="notification-dropdown-list">
                  {branchNotificationPreviewItems.length ? (
                    branchNotificationPreviewItems.map((item, index) => {
                      const Icon = item.icon
                      const isCourseEditRequest =
                        item.kind === 'branch-course-edit-request' || item.kind === 'course-edit-request'
                      const isAdmissionApprovalRequest = item.kind === 'sales-crm-admission-approval-request'
                      const requestStatus = String(item.requestStatus || '').trim().toLowerCase()
                      const isRespondableRequest =
                        (isCourseEditRequest || isAdmissionApprovalRequest) && requestStatus !== 'accepted' && requestStatus !== 'rejected'
                      const notificationId = String(item.id || item.requestId || '').trim()
                      const isProcessing = processingBranchNotification.id === notificationId

                      return (
                        <article
                          key={`${item.id || item.requestId || item.kind || item.title}-${index}`}
                          className={`notification-dropdown-item ${item.unread ? 'is-highlighted' : 'is-muted'} ${isCourseEditRequest ? 'is-course-request' : ''
                            }`.trim()}
                        >
                          <span className={`notification-badge ${item.tone}`} aria-hidden="true">
                            <Icon size={16} strokeWidth={2.2} aria-hidden="true" focusable="false" />
                          </span>
                          <div className="notification-copy">
                            <p>{item.title}</p>
                            <span style={{ whiteSpace: 'pre-line' }}>{item.message}</span>
                            <small>{item.time}</small>
                          </div>

                          <div
                            className="notification-dropdown-item-actions"
                          >
                            {isRespondableRequest ? (
                              <>
                                <button
                                  type="button"
                                  className="notification-dropdown-reject"
                                  onMouseDown={(event) => event.stopPropagation()}
                                  onPointerDown={(event) => event.stopPropagation()}
                                  onClick={(event) => {
                                    event.preventDefault()
                                    event.stopPropagation()
                                    if (isProcessing) return
                                    void rejectBranchRequest(item)
                                  }}
                                >
                                  {isProcessing && processingBranchNotification.action === 'reject' ? 'Rejecting...' : 'Reject'}
                                </button>
                                <button
                                  type="button"
                                  className="notification-dropdown-accept"
                                  onMouseDown={(event) => event.stopPropagation()}
                                  onPointerDown={(event) => event.stopPropagation()}
                                  onClick={(event) => {
                                    event.preventDefault()
                                    event.stopPropagation()
                                    if (isProcessing) return
                                    void acceptBranchRequest(item)
                                  }}
                                >
                                  {isProcessing && processingBranchNotification.action === 'accept' ? 'Accepting...' : 'Accept'}
                                </button>
                              </>
                            ) : null}
                            <button
                              type="button"
                              className="notification-dropdown-view"
                              disabled={isProcessing}
                              onMouseDown={(event) => event.stopPropagation()}
                              onPointerDown={(event) => event.stopPropagation()}
                              onClick={(event) => {
                                event.preventDefault()
                                event.stopPropagation()
                                 viewBranchNotificationDetails(item)
                              }}
                            >
                              {isProcessing && processingBranchNotification.action === 'view' ? 'Loading...' : 'View'}
                            </button>
                          </div>
                        </article>
                      )
                    })
                  ) : (
                    <div className="notification-dropdown-item is-muted" role="presentation">
                      <span className="notification-badge blue" aria-hidden="true">
                        <Bell size={16} strokeWidth={2.2} aria-hidden="true" focusable="false" />
                      </span>
                      <div className="notification-copy">
                        <p>No unread notifications</p>
                        <small>You're all caught up</small>
                      </div>
                    </div>
                  )}
                </div>

                <button className="notification-dropdown-footer" type="button" onClick={openBranchNotifications}>
                  View all notifications
                </button>
              </div>,
              document.body,
            ) : null}
          </div>
        </>

        {!embeddedMode && (
          <div ref={profileMenuRef} className="branch-dashboard-profile-menu-wrap">
            <button
              type="button"
              className="super-admin-profile branch-dashboard-profile-trigger"
              onClick={() => {
                setIsNotificationMenuOpen(false)
                setIsProfileMenuOpen((current) => !current)
              }}
              aria-haspopup="menu"
              aria-expanded={isProfileMenuOpen}
            >
              <AvatarBadge />
              <div className="super-admin-profile-copy">
                <strong>{branchAdminDisplay}</strong>
                <span>{branchEmail}</span>
              </div>
              <ChevronDown size={16} strokeWidth={2.2} className="branch-dashboard-profile-caret" aria-hidden="true" />
            </button>

            {isProfileMenuOpen ? (
              <div className="branch-dashboard-profile-menu" role="menu" aria-label="Branch profile menu">
                <div className="branch-dashboard-profile-menu-header">
                  <AvatarBadge />
                  <div>
                    <strong>{branchAdminDisplay}</strong>
                    <span>Branch Administrator</span>
                  </div>
                </div>
                <div className="branch-dashboard-profile-menu-details">
                  <div><Mail size={15} /><span><small>Email</small><strong>{branchProfile?.branchEmail || user?.email || '—'}</strong></span></div>
                  <div><Shield size={15} /><span><small>Role</small><strong>Branch Admin</strong></span></div>
                </div>
                <button type="button" role="menuitem" className="branch-dashboard-profile-menu-item" onClick={openProfile}>
                  <CircleUserRound size={16} strokeWidth={2.1} />
                  <span>Profile</span>
                </button>

                {mustResetPassword ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="branch-dashboard-profile-menu-item"
                    onClick={openResetPassword}
                  >
                    <RefreshCcw size={16} strokeWidth={2.1} />
                    <span>Reset Password</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    className="branch-dashboard-profile-menu-item"
                    onClick={openForgotPassword}
                  >
                    <RefreshCcw size={16} strokeWidth={2.1} />
                    <span>Forgot Password</span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  className="branch-dashboard-profile-menu-item is-danger"
                  onClick={openLogoutConfirm}
                >
                  <LogOut size={16} strokeWidth={2.1} />
                  <span>Logout</span>
                </button>
              </div>
            ) : null}
          </div>
        )}
        </div>
      </div>
    </header>
  )

  const getStudentCourseDraft = (courseId) => (
    String(studentForm.courseId || '') === String(courseId)
      ? studentForm
      : (studentCourseDrafts[courseId] || (() => {
        const course = studentCourseOptions.find((item) => String(item.id) === String(courseId))
        return {
          courseId,
          courseName: course?.name || '',
          courseAmount: course?.amount || '',
          totalCourseAmount: course?.amount || '',
          discountType: 'FIXED',
          discountValue: '',
          discountAmount: '0',
          finalCourseAmount: course?.amount || '',
          courseMode: getAllowedCourseModes(course?.mode).length === 1
            ? (getAllowedCourseModes(course.mode)[0] === 'ONLINE' ? 'Online' : 'Offline')
            : '',
        }
      })())
  )
  const updateStudentCourseDraft = (courseId, field, value) => {
    if (String(studentForm.courseId || '') === String(courseId)) {
      if (field === 'totalCourseAmount') {
        setStudentForm((current) => ({ ...current, totalCourseAmount: value, courseAmount: value, finalCourseAmount: String(getStudentDiscountSummary({ totalCourseAmount: value, discountType: current.discountType, discountValue: current.discountValue }).finalCourseAmount) }))
        return
      }
      updateStudentField(field, value)
      return
    }
    setStudentCourseDrafts((current) => {
      const base = current[courseId] || { courseId, courseName: studentCourseOptions.find((course) => String(course.id) === String(courseId))?.name || '' }
      return { ...current, [courseId]: { ...base, [field]: value } }
    })
  }
  const getStudentCourseBatchOptions = (draft) => branchBatchGroups
    .filter((group) => String(group?.courseId || group?.branchCourseId || '').trim() === String(draft.courseId || '').trim())
    .flatMap((group) => (Array.isArray(group?.batches) ? group.batches : []).map((batch) => ({
      batchId: String(batch?.batchId || batch?.id || '').trim(),
      batchName: String(batch?.batchName || batch?.batchId || '').trim(),
      batchTiming: formatStudentBatchTiming(batch),
      courseStartDate: batch?.courseStartDate || '',
      courseEndDate: batch?.courseEndDate || '',
      startTime: batch?.startTime || '',
      endTime: batch?.endTime || '',
      startPeriod: batch?.startPeriod || '',
      endPeriod: batch?.endPeriod || '',
      weeklyOffDay: batch?.weeklyOffDay || '',
      facultyId: batch?.facultyId || group?.facultyId || '',
      facultyName: batch?.facultyName || group?.facultyName || '',
      weekType: batch?.weekType || '',
      mode: batch?.mode || '',
      currentCycleId: batch?.currentCycleId || group?.currentCycleId || '',
      isFull: getBatchSeatSummary({ batchId: batch?.batchId || batch?.id, batchName: batch?.batchName, batchTiming: formatStudentBatchTiming(batch), courseId: draft.courseId, totalSeats: batch?.totalSeats || 0, currentCycleId: batch?.currentCycleId || group?.currentCycleId || '' }, branchStudents, currentStudentSeatKeys).isFull,
    })).filter((batch) => batch.batchId && (!draft.classSchedule || String(batch.weekType).toUpperCase() === String(draft.classSchedule).toUpperCase()) && (!draft.courseMode || String(batch.mode).toUpperCase() === String(draft.courseMode).toUpperCase())))
  const amountCourseIds = studentArrangementType === 'SEQUENTIAL' && studentFirstCourseId
    ? [studentFirstCourseId]
    : studentSelectedCourseIds
  const multiCourseAmountTotal = amountCourseIds.reduce((sum, courseId) => {
    const draft = getStudentCourseDraft(courseId)
    return sum + getAllocatedStudentDiscount(courseId, draft, studentSelectedCourseIds, studentArrangementType, studentCommonDiscount, 0).finalCourseAmount
  }, 0)
  const paymentCourseIds = studentArrangementType === 'SEQUENTIAL' && studentFirstCourseId
    ? [studentFirstCourseId]
    : studentSelectedCourseIds
  const multiCoursePaymentPlans = [...new Map(paymentCourseIds
    .flatMap((courseId) => {
      const course = studentCourseOptions.find((item) => String(item.id) === String(courseId))
      return Array.isArray(course?.paymentPlans) ? course.paymentPlans : []
    })
    .filter((plan) => plan?.id)
    .map((plan) => [
      [String(plan.templateName || '').trim().toLowerCase(), String(plan.installmentCount || '').trim(), String(plan.type || '').trim().toLowerCase()].join('|'),
      plan,
    ])).values()]

  return (
    <section className={`super-admin-page branch-dashboard-app-shell ${isSidebarCollapsed ? 'is-sidebar-collapsed' : ''} ${activeSection === 'course-import' ? 'is-course-import-page' : ''} ${admissionOnlyMode ? 'is-sales-admission-only' : ''}`.trim()} onClickCapture={handleInactiveBranchActionClick}>
      <div className="super-admin-shell">
        {isMobileSidebarOpen ? <button type="button" className="super-admin-sidebar-backdrop" aria-label="Close navigation menu" onClick={() => setIsMobileSidebarOpen(false)} /> : null}
        {renderSidebar()}

        <div className="super-admin-main">
          {renderTopbar()}

          <main className="super-admin-content">
            <div className="branch-dashboard-content">
              {activeSection === 'student-360' ? (
                <Student360Page
                  key={student360Id}
                  studentId={decodeURIComponent(student360Id)}
                  student={operationalBranchStudents.find((student) => [student?.studentId, student?.studentCode, student?.id, student?._id].map((value) => String(value || '').trim().toLowerCase()).includes(String(decodeURIComponent(student360Id)).trim().toLowerCase()))}
                  facultyTodayWorkEntries={facultyTodayWorkEntries}
                  branchCourseCards={branchCourseCards}
                  branchBatchGroups={branchBatchGroups}
                  isAssignmentBatchFull={(batch) => {
                    const targetStudentId = String(decodeURIComponent(student360Id)).trim().toLowerCase()
                    const targetStudent = operationalBranchStudents.find((record) => [record?.studentId, record?.studentCode, record?.id, record?._id].some((value) => String(value || '').trim().toLowerCase() === targetStudentId))
                    return getBatchSeatSummary(batch, operationalBranchStudents, getStudentSeatKeys(targetStudent || {})).isFull
                  }}
                  resolveCourseEndDate={(startDate, batch, course) => calculateBatchCourseEndDate(startDate, batch.weekType, batch.mode, course?.hours || course?.duration, batch, instituteLeaves)}
                  branch={branchProfile || branchData}
                  paymentHistory={allPaymentHistoryRecords}
                  onBack={() => embeddedMode && onEmbeddedStudent360Back ? onEmbeddedStudent360Back() : embeddedMode ? goToBranchSection('students') : navigate('/branch-dashboard?section=students')}
                  onDownloadAttendance={(student) => setAttendanceReportTarget({ mode: 'student', record: student })}
                  onDownloadPaymentReceipt={(payment, student) => downloadBranchStudentReceipt(payment, student, {
                    branchProfile,
                    branchLocation,
                    branchEmail,
                    branchAdminDisplay,
                  })}
                  onViewCalendar={(student) => {
                    const studentKey = student?.studentId || student?.id || ''
                    if (embeddedMode) {
                      navigate({ pathname: location.pathname, search: `?section=student-calendar&student=${encodeURIComponent(studentKey)}` })
                    } else {
                      navigate(`/branch-dashboard/students/${encodeURIComponent(studentKey)}/calendar`)
                    }
                  }}
                  onEdit={(student) => {
                    void openEditStudentForm(student)
                  }}
                />
              ) : null}
              {activeSection === 'student-calendar' ? (
                <StudentCalendarPage
                  studentId={decodeURIComponent(studentCalendarId)}
                  student={operationalBranchStudents.find((student) => [student?.studentId, student?.studentCode, student?.id, student?._id].map((value) => String(value || '').trim().toLowerCase()).includes(String(decodeURIComponent(studentCalendarId)).trim().toLowerCase()))}
                  facultyProfile={getBranchStudentCalendarFaculty(
                    operationalBranchStudents.find((student) => [student?.studentId, student?.studentCode, student?.id, student?._id].map((value) => String(value || '').trim().toLowerCase()).includes(String(decodeURIComponent(studentCalendarId)).trim().toLowerCase())),
                    branchFacultyRecords,
                    branchBatchGroups,
                  )}
                  backPath="/branch-dashboard?section=students"
                  onBack={() => navigate('/branch-dashboard?section=students')}
                />
              ) : null}
              {activeSection === 'completed-students' ? <CompletedStudentsPage academicProgressByStudent={branchAcademicProgressByStudent} branchAdminName={branchAdminDisplay} completedStudents={EMPTY_COMPLETED_STUDENTS} completedStudentsLoading={false} courseCatalog={branchCourseCards} onDeleted={reloadBranchStudents} paymentHistoryRecords={allPaymentHistoryRecords} students={branchStudentsForDisplay} /> : null}
              <BranchMonthlyReportModal isOpen={isStudentMonthlyReportOpen} onClose={() => setIsStudentMonthlyReportOpen(false)} reportVariant="monthly" />
              {activeSection === 'faculty-skills' ? <FacultySkillsUpgradePage embedded branchId={branchData?.id || branchData?.branchId || branchProfile?.id || branchProfile?.branchId || ''} /> : null}
              {activeSection === 'dashboard' ? (
                isSalesAdminDashboardMode && hasLeadManagementAccess ? (
                  <SalesAdminDashboardPage embeddedBranchAdmin onSwitchDashboard={() => setIsSalesAdminDashboardMode(false)} />
                ) : (
                <>
                  <div className="branch-dashboard-overview-intro">
                    <div className="branch-dashboard-overview-intro-heading">
                      <h1>Dashboard</h1>
                      {(!embeddedMode && role === 'branch-admin') || embeddedMode ? (
                        <div className="branch-dashboard-header-actions">
                          <button type="button" className="branch-dashboard-customize-button" onClick={() => { setDashboardWidgets(savedDashboardWidgets); setIsWidgetCustomizerOpen(true) }}>
                            <LayoutGrid size={17} strokeWidth={2.4} />
                            <span>Customize Dashboard</span>
                          </button>
                          {hasLeadManagementAccess ? (
                            <button type="button" className="branch-dashboard-customize-button branch-dashboard-switch-sales-button" onClick={() => setIsSalesAdminDashboardMode(true)}>
                              <BriefcaseBusiness size={17} strokeWidth={2.3} />
                              <span>Switch Sales Admin</span>
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="branch-dashboard-refresh-button"
                            onClick={() => void refreshBranchDashboard()}
                            disabled={isDashboardRefreshing}
                            aria-label={isDashboardRefreshing ? 'Refreshing dashboard' : 'Refresh dashboard'}
                            title={isDashboardRefreshing ? 'Refreshing dashboard' : 'Refresh dashboard'}
                          >
                            <RefreshCcw size={17} strokeWidth={2.2} className={isDashboardRefreshing ? 'is-spinning' : ''} />
                          </button>
                        </div>
                      ) : null}
                    </div>
                    <p>{branchTitle} collection and fee overview</p>
                  </div>

                  {!embeddedMode && mustResetPassword ? (
                    <section className="branch-dashboard-password-alert" aria-live="polite">
                      <div className="branch-dashboard-password-alert-copy">
                        <strong>Temporary password still active</strong>
                        <p>
                          You have not reset your temporary password yet. Please reset it now to secure your branch dashboard account.
                        </p>
                      </div>
                      <Button type="button" onClick={openResetPassword}>
                        Reset Password
                      </Button>
                    </section>
                  ) : null}
                

                  <div className="branch-dashboard-filter-bar">
                    <label><span>Course</span><select value={dashboardCourseDraft} onChange={(event) => { setDashboardCourseDraft(event.target.value); setDashboardBatchDraft('all') }} aria-label="Filter by course">
                      <option value="all">All Courses</option>
                      {dashboardFilterOptions.courses.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                    </select></label>
                    <label><span>Batch</span><select value={dashboardBatchDraft} onChange={(event) => setDashboardBatchDraft(event.target.value)} aria-label="Filter by batch">
                      <option value="all">All Batches</option>
                      {dashboardFilterOptions.batches.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                    </select></label>
                    <label><span>Date</span><select value={dashboardDatePresetDraft} onChange={(event) => {
                      const preset = event.target.value
                      setDashboardDatePresetDraft(preset)
                      if (preset !== 'CUSTOM') {
                        const range = getBranchDashboardDateRange(preset)
                        setDashboardDateFromDraft(range.from)
                        setDashboardDateToDraft(range.to)
                      }
                    }} aria-label="Select dashboard date range">
                      <option value="TODAY">Today</option>
                      <option value="THIS_WEEK">This week</option>
                      <option value="THIS_MONTH">This month</option>
                      <option value="CUSTOM">Custom date range</option>
                    </select></label>
                    {dashboardDatePresetDraft === 'CUSTOM' ? (
                      <div className="branch-dashboard-date-range-controls">
                        <label><span>From</span><input type="date" value={dashboardDateFromDraft} max={dashboardDateToDraft || undefined} onChange={(event) => setDashboardDateFromDraft(event.target.value)} aria-label="Custom date range start" /></label>
                        <label><span>To</span><input type="date" value={dashboardDateToDraft} min={dashboardDateFromDraft || undefined} onChange={(event) => setDashboardDateToDraft(event.target.value)} aria-label="Custom date range end" /></label>
                      </div>
                    ) : null}
                    <button type="button" className="dashboard-filter-apply" disabled={dashboardDatePresetDraft === 'CUSTOM' && (!dashboardDateFromDraft || !dashboardDateToDraft || dashboardDateFromDraft > dashboardDateToDraft)} onClick={() => {
                      setDashboardCourseFilter(dashboardCourseDraft)
                      setDashboardBatchFilter(dashboardBatchDraft)
                      setDashboardDatePreset(dashboardDatePresetDraft)
                      setDashboardDateFrom(dashboardDateFromDraft)
                      setDashboardDateTo(dashboardDateToDraft)
                    }}>Apply</button>
                    <button type="button" className="dashboard-filter-reset" onClick={() => {
                      const range = getBranchDashboardDateRange('THIS_MONTH')
                      setDashboardCourseDraft('all')
                      setDashboardBatchDraft('all')
                      setDashboardDatePresetDraft('THIS_MONTH')
                      setDashboardDateFromDraft(range.from)
                      setDashboardDateToDraft(range.to)
                      setDashboardCourseFilter('all')
                      setDashboardBatchFilter('all')
                      setDashboardDatePreset('THIS_MONTH')
                      setDashboardDateFrom(range.from)
                      setDashboardDateTo(range.to)
                    }}>Reset</button>
                  </div>

                  <div className="branch-dashboard-stats branch-dashboard-finance-stats">
                    {[
                      {
                        label: admissionsSummaryLabel,
                        value: dashboardData.currentMonthStudents,
                        note: 'Students Joined',
                        Icon: Users,
                        TrailIcon: ArrowUpRight,
                        tone: 'green',
                        onClick: () => goToBranchSection('students'),
                      },
                      {
                        label: 'Total Revenue',
                        value: formatBranchRupees(dashboardData.totalFee),
                        note: 'Across All Batches',
                        Icon: IndianRupee,
                        TrailIcon: ArrowUpRight,
                        tone: 'amber',
                        onClick: () => {
                          setRecordPaymentStudent(null)
                          setPaymentHistoryPage(1)
                          setShowPaymentHistory(true)
                          goToBranchSection('payments')
                        },
                      },
                      {
                        label: 'Total Collected',
                        value: formatBranchRupees(dashboardData.totalCollected),
                        note: 'Received Payments',
                        Icon: Wallet,
                        TrailIcon: ArrowDownRight,
                        tone: 'red',
                        onClick: () => {
                          setRecordPaymentStudent(null)
                          setPaymentHistoryPage(1)
                          setShowPaymentHistory(true)
                          goToBranchSection('payments')
                        },
                      },
                      {
                        label: 'Outstanding',
                        value: formatBranchRupees(dashboardData.outstanding),
                        note: discontinuedFinancialSummary.totalNotCollectible > 0
                          ? `Outstanding reduced by ${formatBranchRupees(discontinuedFinancialSummary.totalNotCollectible)} because of approved student discontinuation`
                          : 'Pending Balance',
                        Icon: UserRound,
                        TrailIcon: UserRound,
                        tone: 'violet',
                        onClick: () => {
                          setRecordPaymentStudent(null)
                          setPaymentHistoryPage(1)
                          setShowPaymentHistory(true)
                          goToBranchSection('payments')
                        },
                      },
                      {
                        label: 'Due Today',
                        value: formatBranchRupees(dashboardData.dueToday.reduce((sum, item) => sum + Math.max(item.amount - item.paidAmount, 0), 0)),
                        note: `${new Set(dashboardData.dueToday.map((item) => String(item.student?.id || item.student?.studentId || item.student?.studentName || '').trim()).filter(Boolean)).size} Students`,
                        Icon: FileText,
                        TrailIcon: CalendarDays,
                        tone: 'blue',
                        onClick: () => goToBranchSection('students'),
                      },
                      {
                        label: 'Due This Week',
                        value: formatBranchRupees(dashboardData.dueThisWeek.reduce((sum, item) => sum + Math.max(item.amount - item.paidAmount, 0), 0)),
                        note: `${new Set(dashboardData.dueThisWeek.map((item) => String(item.student?.id || item.student?.studentId || item.student?.studentName || '').trim()).filter(Boolean)).size} Students`,
                        Icon: Clock3,
                        TrailIcon: ArrowUpRight,
                        tone: 'sky',
                        onClick: () => goToBranchSection('students'),
                      },
                      {
                        label: 'Overdue Amount',
                        value: formatBranchRupees(dashboardData.overdue.reduce((sum, item) => sum + Math.max(item.amount - item.paidAmount, 0), 0)),
                        note: `${new Set(dashboardData.overdue.map((item) => String(item.student?.id || item.student?.studentId || item.student?.studentName || '').trim()).filter(Boolean)).size} Students`,
                        Icon: CalendarDays,
                        TrailIcon: ArrowDownRight,
                        tone: 'rose',
                        onClick: () => goToBranchSection('students'),
                      },
                      {
                        label: 'Batch Availability',
                        value: availableBatchRecords.length,
                        note: 'Batches ending',
                        Icon: CalendarClock,
                        TrailIcon: ArrowUpRight,
                        tone: 'sky',
                        onClick: () => goToBranchSection('batches'),
                      },
                      {
                        label: 'Collection %',
                        value: `${formatBranchPercentage(dashboardData.collectionPercentage)}%`,
                        note: 'Collected / Total Due',
                        Icon: BadgePercent,
                        TrailIcon: PieChart,
                        tone: 'green',
                      },
                    ].sort((left, right) => { const leftWidget = dashboardWidgets.find((widget) => widget.widgetKey === dashboardWidgetKeyByLabel[left.label]); const rightWidget = dashboardWidgets.find((widget) => widget.widgetKey === dashboardWidgetKeyByLabel[right.label]); return Number(rightWidget?.isPinned === true) - Number(leftWidget?.isPinned === true) || Number(leftWidget?.displayOrder || 0) - Number(rightWidget?.displayOrder || 0) }).filter(({ label }) => isDashboardWidgetVisible(label)).map(({ label, value, note, Icon, TrailIcon, tone, onClick }) => (
                      <article
                        key={label}
                        className={`branch-dashboard-stat-card tone-${tone}${onClick ? ' is-clickable' : ''}${label === 'This Month Admissions' ? ' is-admissions-card' : ''}${isBranchDashboardOverviewLoading ? ' is-loading' : ''}`} aria-busy={isBranchDashboardOverviewLoading}
                        onClick={onClick}
                        role={onClick ? 'button' : undefined}
                        tabIndex={onClick ? 0 : undefined}
                        onKeyDown={onClick ? (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onClick() } } : undefined}
                      >
                        <div className="branch-dashboard-stat-card-icon" aria-hidden="true">
                          <Icon size={34} strokeWidth={2.2} />
                        </div>
                        <div className="branch-dashboard-stat-card-copy">
                          <span>{label}</span>
                          <strong>{isBranchDashboardOverviewLoading ? <span className="sa-metric-skeleton-value branch-dashboard-metric-skeleton-value" aria-hidden="true" /> : value}</strong>
                          <div className={`branch-dashboard-stat-card-footer${label === 'Outstanding' && discontinuedFinancialSummary.totalNotCollectible > 0 ? ' has-reduction' : ''}`}>
                            {isBranchDashboardOverviewLoading ? <span className="sa-metric-skeleton-meta branch-dashboard-metric-skeleton-note" aria-hidden="true" /> : label === 'Outstanding' && discontinuedFinancialSummary.totalNotCollectible > 0 ? <>
                              <small className="branch-dashboard-stat-card-reduction" tabIndex="0" data-tooltip={discontinuedFinancialSummary.reductionDetails} aria-label={discontinuedFinancialSummary.reductionDetails}><ArrowDownRight size={15} strokeWidth={2.5} />{formatBranchRupees(discontinuedFinancialSummary.totalNotCollectible)}</small>
                            </> : <small aria-label={note}>{note}</small>}
                          </div>
                        </div>
                        <div className="branch-dashboard-stat-card-trail" aria-hidden="true">
                          <TrailIcon size={20} strokeWidth={2.2} />
                        </div>
                      </article>
                    ))}
                  </div>

                  <BranchStudentAttendance key={branchId} branchId={branchId} />
                  <div className="branch-dashboard-feature-grid">
                  <section className="branch-dashboard-analytics-card batch-availability-overview" aria-label="Batch Availability Overview">
                    <div className="branch-dashboard-analytics-heading batch-availability-heading">
                      <CalendarClock className="batch-availability-heading-icon" size={46} strokeWidth={1.8} aria-hidden="true" />
                      <div><span>Batch Availability Overview</span><h2>Batches ending within the next 4 days</h2></div>
                    </div>
                    {isBranchDashboardOverviewLoading ? <div className="branch-dashboard-batch-skeleton" role="status" aria-label="Loading batch availability">{[1, 2, 3].map((row) => <div className="branch-dashboard-batch-skeleton-row" key={row}><span /><i /><b /><em /></div>)}</div> : availableBatchRecords.length ? <div className="batch-availability-chart">
                      {availableBatchRecords.map((batch) => <div className="batch-availability-chart-row" key={`${batch.batchId}-${batch.courseEndDate}`}>
                        <div className="batch-availability-chart-label"><strong>{batch.courseName || 'Course'}</strong><small>({batch.batchId})</small></div>
                        <div className="batch-availability-chart-track"><span className={`tone-${batch.tone}`} style={{ width: `${batch.remainingDays === 0 ? 4 : Math.max(8, (batch.remainingDays / 4) * 100)}%` }} /></div>
                        <strong className={`batch-availability-value tone-${batch.tone}`}>{batch.remainingDays} {batch.remainingDays === 1 ? 'day' : 'days'}</strong>
                        <span className={`batch-availability-status tone-${batch.tone}`}><i aria-hidden="true" />{batch.label}</span>
                      </div>)}
                    </div> : <p className="dashboard-empty-state">No batches ending within the next 4 days</p>}
                    <div className="batch-availability-guide" aria-label="Batch availability status guide">
                      <strong>💡 <span>Status Guide</span></strong>
                      <span><i className="tone-today" /> <b>0 days</b><small>Ends today</small></span>
                      <span><i className="tone-soon" /> <b>1-3 days</b><small>Ending soon</small></span>
                      <span><i className="tone-available" /> <b>4 days</b><small>Later</small></span>
                    </div>
                  </section>

                  <section className="branch-dashboard-analytics-card trending-courses-overview" aria-label="Trending Courses">
                    <div className="branch-dashboard-analytics-heading trending-courses-heading">
                      <Flame className="trending-courses-heading-icon" size={28} strokeWidth={2.2} aria-hidden="true" />
                      <div><span>Trending Courses</span><h2>Top 3 courses based on student admissions</h2></div>
                    </div>
                    {isBranchDashboardOverviewLoading ? <div className="trending-courses-list" role="status" aria-label="Loading trending courses">{[1, 2, 3].map((row) => <article className="trending-course-card branch-dashboard-trending-skeleton" key={row}><span className="branch-dashboard-trending-skeleton-rank" /><div className="trending-course-copy"><strong /><span /></div></article>)}</div> : trendingCourses.length ? <div className="trending-courses-list">
                      {trendingCourses.map((course) => <article className={`trending-course-card rank-${course.rank}`} key={course.courseId}>
                        <span className="trending-course-rank">#{course.rank}</span>
                        <div className="trending-course-copy"><strong>{course.courseName}</strong><span><b>{course.totalAdmissions}</b> Admissions</span></div>
                      </article>)}
                    </div> : <p className="dashboard-empty-state">No trending courses available yet.</p>}
                  </section>
                  </div>

                  <section className="branch-dashboard-admission-target-card" aria-label="Next month admission target">
                    <div className="branch-dashboard-admission-target-heading">
                      <strong>Next Month Admission Target</strong>
                      <span><CalendarDays size={14} strokeWidth={2.2} />{nextMonthLabel}</span>
                    </div>
                    <div className="branch-dashboard-admission-target-grid">
                      <div className="branch-dashboard-admission-target-labels">
                        <span><Users size={18} strokeWidth={2.1} />Admissions</span>
                        <span><IndianRupee size={18} strokeWidth={2.1} />Value</span>
                      </div>
                      <div className="branch-dashboard-admission-target-column is-expected">
                        <strong>Expected</strong>
                        <b>{isBranchDashboardOverviewLoading ? <span className="branch-dashboard-target-value-skeleton" aria-hidden="true" /> : nextMonthExpectedAdmissions}</b>
                        <small>Students</small>
                        <b>{isBranchDashboardOverviewLoading ? <span className="branch-dashboard-target-value-skeleton is-wide" aria-hidden="true" /> : formatBranchRupees(Math.round(nextMonthExpectedValue))}</b>
                      </div>
                      <div className="branch-dashboard-admission-target-column is-target">
                        <strong>Target</strong>
                        <b>{isBranchDashboardOverviewLoading ? <span className="branch-dashboard-target-value-skeleton" aria-hidden="true" /> : nextMonthTargetAdmissions}</b>
                        <small>Students</small>
                        <b>{isBranchDashboardOverviewLoading ? <span className="branch-dashboard-target-value-skeleton is-wide" aria-hidden="true" /> : formatBranchRupees(Math.round(nextMonthTargetValue))}</b>
                      </div>
                    </div>
                  </section>

                  {/* <div className="branch-dashboard-quick-links">
                    <strong>Quick Links</strong>
                    <button type="button" onClick={() => { setRecordPaymentStudent({}); goToBranchSection('payments') }}>Record Payment</button>
                    <button type="button" onClick={() => goToBranchSection('payments')}>Due List</button>
                    <button type="button" onClick={() => { setPaymentStatusFilter('overdue'); goToBranchSection('payments') }}>Overdue List</button>
                    <button type="button" onClick={openAddStudentForm}>Add Student</button>
                  </div> */}

                  <div className="branch-dashboard-analytics-grid">
                    <section className="branch-dashboard-analytics-card dashboard-collection-trend-card">
                      <div className="branch-dashboard-analytics-heading"><div><span>Collection Trend</span><h2>Payment collections</h2></div><select className="dashboard-trend-select" value={dashboardTrendMode} onChange={(event) => setDashboardTrendMode(event.target.value)} aria-label="Collection trend period"><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div>
                      <div className="dashboard-trend-chart-shell" aria-busy={isBranchDashboardOverviewLoading}>
                        {isBranchDashboardOverviewLoading ? <div className="branch-dashboard-chart-skeleton" role="status" aria-label="Loading collection trend">{[18, 34, 56, 42, 70, 48, 62].map((height, index) => <span style={{ height: `${height}%` }} key={index} />)}</div> : <>
                        <div className="dashboard-trend-y-axis" aria-hidden="true"><span>{formatBranchRupees(dashboardData.trendMax)}</span><span>₹0</span></div>
                        <div className="dashboard-trend-chart" aria-label={`${dashboardTrendMode} collection trend chart`}>
                          {dashboardData.trend.map((item) => <div className="dashboard-trend-column" key={`${item.label}-${item.value}`} data-tooltip-label={item.label} data-tooltip-amount={formatBranchRupees(item.value)}><span style={{ height: `${dashboardData.trendMax ? Math.max(3, (item.value / dashboardData.trendMax) * 100) : 3}%` }} /><small>{item.label}</small></div>)}
                        </div>
                        </>}
                      </div>
                    </section>
                    <section className="branch-dashboard-analytics-card dashboard-fee-status-card">
                      <div className="branch-dashboard-analytics-heading"><div><span>Fee Status</span><h2>Collection breakdown</h2></div></div>
                      {isBranchDashboardOverviewLoading ? <BranchDashboardFeeStatusSkeleton /> : <FeeStatusDonut values={[
                        ['Collected', dashboardData.statusValues[0], 'is-collected'],
                        ['Outstanding', dashboardData.statusValues[1], 'is-pending'],
                        ['Overdue', dashboardData.statusValues[2], 'is-overdue'],
                        ['Target', dashboardData.totalFee, 'is-target'],
                      ]} />}
                    </section>
                  </div>

                  <div className="branch-dashboard-dashboard-table-grid">
                    <section className="branch-dashboard-analytics-card dashboard-list-card dashboard-reference-payment-card">
                      <div className="branch-dashboard-analytics-heading"><div><span>Recent Payments</span><h2>Latest collections</h2></div><button type="button" onClick={() => goToBranchSection('payments')}>View all</button></div>
                      <div className="dashboard-mini-table" aria-busy={isBranchDashboardOverviewLoading}>
                        {isBranchDashboardOverviewLoading ? <BranchDashboardMiniListSkeleton label="Loading recent payments" /> : <>
                          {dashboardData.payments.slice(0, 5).map((payment, index) => <div className="dashboard-payment-row" key={`reference-${payment.id}`}><span className={`dashboard-row-avatar avatar-tone-${index % 4}`}>{String(payment.studentName || '?').trim().charAt(0).toUpperCase()}</span><div className="dashboard-row-copy"><strong>{payment.studentName}</strong><small>{payment.course} · {payment.payAgainst || 'Payment'}</small></div><div className="dashboard-row-amount"><b>{formatBranchRupees(payment.amount)}</b><small>{getDashboardPaymentMoment(payment.dateRaw || payment.paymentDate)}</small></div></div>)}
                          {!dashboardData.payments.length ? <p className="dashboard-empty-state">No payments found for the selected filters.</p> : null}
                        </>}
                      </div>
                    </section>
                    <section className="branch-dashboard-analytics-card dashboard-list-card dashboard-reference-due-card">
                      <div className="branch-dashboard-analytics-heading"><div><span>Attention Needed</span><h2>Upcoming and overdue dues</h2></div><button type="button" onClick={() => goToBranchSection('students')}>Open list</button></div>
                      <div className="dashboard-mini-table" aria-busy={isBranchDashboardOverviewLoading}>
                        {isBranchDashboardOverviewLoading ? <BranchDashboardMiniListSkeleton label="Loading urgent dues" /> : <>
                          {[...dashboardData.dueToday, ...dashboardData.dueSoon, ...dashboardData.overdue].slice(0, 5).map((item) => { const dueMeta = getDashboardDueMeta(item.dueDate); return <div className="dashboard-due-row" key={`reference-${item.student.id}-${item.installmentNumber}-${item.dueDate}`}><div className="dashboard-row-copy"><strong>{item.student.studentName}</strong><small>{item.dueDate} · Installment {item.installmentNumber || '-'}</small></div><div className="dashboard-row-amount"><b>{formatBranchRupees(Math.max(item.amount - item.paidAmount, 0))}</b><span className={`dashboard-due-badge is-${dueMeta.tone}`}>{dueMeta.label}</span></div></div> })}
                          {!dashboardData.dueToday.length && !dashboardData.dueSoon.length && !dashboardData.overdue.length ? <p className="dashboard-empty-state">No urgent dues found.</p> : null}
                        </>}
                      </div>
                      {/* {dashboardData.overdue.length ? <button type="button" className="dashboard-overdue-link" onClick={() => { setPaymentStatusFilter('overdue'); goToBranchSection('payments') }}>View all overdue <span>›</span></button> : null} */}
                    </section>
                  </div>
                </>
                )
              ) : null}

              {activeSection === 'institute-leave' || activeSection === 'faculty-leave' ? <InstituteLeavePage key={activeSection} initialViewMode={activeSection === 'faculty-leave' ? 'faculty' : 'institute'} /> : null}
              {activeSection === 'sales-admin-leave-requests' ? <BranchSalesAdminLeaveRequestsPage /> : null}
              {activeSection === 'progress-notifications' ? <ProgressNotificationsView branch={branchScope} /> : null}
              {activeSection === 'faculty-edit-requests' ? <FacultyEditRequestsView /> : null}
              {activeSection === 'discontinuations' ? <BranchDiscontinuationManagementPage /> : null}
              {activeSection === 'lead-management' ? <LeadManagementPage branchId={branchData?.id || branchData?.branchId || branchProfile?.id || branchProfile?.branchId || ''} branchAdminView={!isSuperAdminEmbeddedView && String(role || '').toUpperCase().replace(/[^A-Z0-9]/g, '') === 'BRANCHADMIN'} salesAdminId={branchData?.salesAdminId || ''} branchRoleAccess={resolvedBranchRoleAccess || branchData?.roleAccess || ''} superAdminView={isSuperAdminEmbeddedView} /> : null}
              {activeSection === 'admissions' ? <BranchAdmissionsHub key={location.search} branchData={branchData} branchAdminName={branchProfile?.branchAdminName || user?.name || branchData?.branchAdminName || 'Branch Admin'} canViewSalesAdmissionPipeline={hasLeadManagementAccess} /> : null}
              {activeSection === 'sales-crm-reports' ? <SalesCrmReportPage branchScoped branchId={branchProfile?.id || branchData?.id || ''} branchName={branchProfile?.branchName || branchData?.branchName || ''} branchAdminId={branchProfile?.adminUserId || branchData?.adminUserId || user?.id || ''} branchAdminName={branchProfile?.branchAdminName || user?.name || 'Branch Admin'} pendingLeadsHref="/branch-dashboard?section=lead-management&tab=pending" /> : null}
              {activeSection === 'branch-reports' ? (
                <BranchReportsAnalyticsPage
                  students={branchStudentsForDisplay}
                  batchGroups={branchBatchGroups}
                  branchId={branchProfile?.id || branchProfile?.branchId || branchData?.id || branchData?.branchId || ''}
                  compactHeader
                />
              ) : null}
              {activeSection === 'calendar' ? <BranchCalendarPage /> : null}
              {activeSection === 'exams-results' ? <BranchExamResultsPage branchId={branchProfile?.id || branchProfile?.branchId || branchData?.id || branchData?.branchId || ''} /> : null}
              {activeSection === 'academic-tests' ? <AcademicTestPage /> : null}
              {activeSection === 'notifications' ? (
                <section className="notifications-page branch-notifications-page">
                  <header className="notifications-page-header">
                    <div className="notifications-page-copy">
                      <p className="eyebrow">Notifications</p>
                      <h2>Notifications</h2>
                      <p>
                        You have <strong>{branchNotificationTotalCount}</strong> notifications to go through
                        {branchPageUnreadNotificationCount ? (
                          <span> and {branchPageUnreadNotificationCount} unread items</span>
                        ) : null}{' '}
                        for {branchTitle}.
                      </p>
                    </div>

                    <div className="notifications-page-actions">
                      <button
                        type="button"
                        className="notifications-back-button"
                        onClick={() => goToBranchSection('dashboard')}
                      >
                        <ArrowLeft size={16} strokeWidth={2.2} aria-hidden="true" focusable="false" />
                        Back to dashboard
                      </button>

                    </div>
                  </header>

                  <div className="branch-notification-date-toolbar" aria-label="Filter notifications by date">
                    <div className="branch-notification-date-filters">
                      {[['all', 'All'], ['today', 'Today'], ['yesterday', 'Yesterday'], ['last7days', 'Last 7 Days'], ['thismonth', 'This Month'], ['custom', 'Custom Range']].map(([value, label]) => (
                        <button type="button" key={value} className={branchNotificationDatePreset === value ? 'is-active' : ''} onClick={() => { setBranchNotificationPage(1); setBranchNotificationDatePreset(value) }}>{label}</button>
                      ))}
                    </div>
                    {branchNotificationDatePreset === 'custom' ? <div className="branch-notification-date-range">
                      <label>From Date<input type="date" value={branchNotificationFromDate} max={branchNotificationToDate || undefined} onChange={(event) => { setBranchNotificationPage(1); setBranchNotificationFromDate(event.target.value) }} /></label>
                      <label>To Date<input type="date" value={branchNotificationToDate} min={branchNotificationFromDate || undefined} onChange={(event) => { setBranchNotificationPage(1); setBranchNotificationToDate(event.target.value) }} /></label>
                    </div> : null}
                  </div>
                  <div className="branch-notification-toolbar">
                    <div className="branch-notification-status-filters" aria-label="Filter by read status">
                      {[['all', 'All'], ['unread', 'Unread'], ['read', 'Read']].map(([value, label]) => <button type="button" key={value} className={branchNotificationStatusFilter === value ? 'is-active' : ''} onClick={() => { setBranchNotificationPage(1); setBranchNotificationStatusFilter(value) }}>{label}</button>)}
                    </div>
                    <div className="branch-notification-toolbar-actions">
                      <label>Sort<select value={branchNotificationSort} onChange={(event) => { setBranchNotificationPage(1); setBranchNotificationSort(event.target.value) }}><option value="newest">Newest First</option><option value="oldest">Oldest First</option></select></label>
                      <button type="button" className="notifications-mark-read" onClick={markAllBranchNotificationsAsRead} disabled={isMarkingBranchNotifications || !branchPageUnreadNotificationCount}><CheckCheck size={16} strokeWidth={2.2} aria-hidden="true" focusable="false" />{isMarkingBranchNotifications ? 'Marking...' : 'Mark all as read'}</button>
                    </div>
                  </div>

                  <div className="notifications-feed">
                    {isBranchNotificationsLoading ? (
                      <div className="branch-notification-page-skeleton" role="status" aria-label="Loading notifications">
                        {Array.from({ length: 5 }, (_, index) => (
                          <div className="branch-notification-page-skeleton-card" key={`notification-loading-${index}`} aria-hidden="true">
                            <span className="branch-notification-skeleton-icon" />
                            <span className="branch-notification-skeleton-copy">
                              <i className="branch-notification-skeleton-line title" />
                              <i className="branch-notification-skeleton-line body" />
                              <i className="branch-notification-skeleton-line time" />
                            </span>
                            <span className="branch-notification-skeleton-line time" />
                          </div>
                        ))}
                      </div>
                    ) : paginatedBranchNotificationSections.length ? (
                      paginatedBranchNotificationSections.map((section) => (
                        <BranchNotificationGroup
                          key={section.label}
                          label={section.label}
                          items={section.items}
                           onView={viewBranchNotificationDetails}
                          onAcceptRequest={acceptBranchRequest}
                          onRejectRequest={rejectBranchRequest}
                          onReviewDiscontinuation={reviewStudentDiscontinuationNotification}
                          processingNotification={processingBranchNotification}
                          showDetails
                        />
                      ))
                    ) : (
                      <div className="notifications-empty-state">
                        <span className="notifications-empty-state-icon" aria-hidden="true">
                          <Bell size={22} strokeWidth={2.2} />
                        </span>
                        <div>
                          <h3>No notifications yet</h3>
                          <p>Branch login and faculty activity updates will appear here automatically.</p>
                        </div>
                      </div>
                    )}
                  </div>
                  {branchNotificationRows.length > branchNotificationPageSize ? (
                    <PaginationBar
                      className="notifications-page-pagination"
                      currentPage={safeBranchNotificationPage}
                      totalPages={branchNotificationTotalPages}
                      onPageChange={setBranchNotificationPage}
                      label="Notification pagination"
                      previousLabel="Previous"
                      nextLabel="Next"
                      visiblePageCount={2}
                      summaryText={['Showing', (safeBranchNotificationPage - 1) * branchNotificationPageSize + 1, '–', Math.min(safeBranchNotificationPage * branchNotificationPageSize, branchNotificationRows.length), 'of', branchNotificationRows.length].join(' ')}
                    />
                  ) : null}
                  <BranchNotificationDetailsModal
                    notification={selectedBranchNotification}
                    onClose={() => setSelectedBranchNotification(null)}
                  />
                </section>
              ) : null}

              {activeSection === 'students' ? (
                <BranchDashboardSection
                  title="Students"
                  description="Manage student registrations for this branch."
                  actions={(
                    <>
                      <button
                        type="button"
                        className="button button-solid"
                        onClick={openAddStudentForm}
                      >
                        + Add Student
                      </button>
                      <button
                        type="button"
                        className="branch-student-monthly-report-button"
                        onClick={() => setIsStudentMonthlyReportOpen(true)}
                      >
                        <Download size={16} aria-hidden="true" /> Monthly Report
                      </button>
                      <div className="branch-dashboard-section-summary">
                        <span>Total students:</span>
                        <strong>{filteredBranchStudents.length}</strong>
                      </div>
                    </>
                  )}
                >
                  <div className="faculty-search-filter-bar branch-student-management-toolbar" style={{ marginBottom: '16px' }}>
                    <div
                      className="faculty-search-wrapper"
                      style={{
                        display: 'flex',
                        gap: '8px',
                        width: '370px',
                      }}
                    >
                      <input
                        type="text"
                        placeholder="Search Student"
                        value={studentSearchTerm}
                        onChange={(e) => {
                          const nextValue = e.target.value
                          setStudentSearchTerm(nextValue)
                          if (!nextValue.trim() && appliedStudentSearchTerm) {
                            setAppliedStudentSearchTerm('')
                            setStudentPage(1)
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            setAppliedStudentSearchTerm(studentSearchTerm.trim())
                            setStudentPage(1)
                          }
                        }}
                        className="faculty-search-input"
                        style={{
                          flex: 1,
                          minWidth: 0,
                        }}
                      />

                      <button
                        type="button"
                        className="button button-solid"
                        onClick={() => {
                          setAppliedStudentSearchTerm(studentSearchTerm.trim())
                          setStudentPage(1)
                        }}
                        style={{
                          height: '46px',
                          padding: '0 20px',
                          whiteSpace: 'nowrap',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        Search
                      </button>
                    </div>
                    <div className="branch-student-filter-controls" aria-label="Student filters">
                      <BranchStudentCourseFilter
                        value={studentCourseFilter}
                        width={170}
                        ariaLabel="Filter students by course"
                        options={[
                          { value: 'all', label: 'All courses' },
                          ...studentFilterOptions.courses.map(([value, label]) => ({ value, label })),
                        ]}
                        onChange={(value) => { setStudentCourseFilter(value); setStudentPage(1) }}
                      />
                      <BranchCourseFilterSelect
                        value={studentStatusFilter}
                        width={170}
                        ariaLabel="Filter students by status"
                        options={[
                          { value: 'all', label: 'All status' },
                          ...studentLifecycleFilterOptions,
                          ...studentFilterOptions.statuses
                            .filter(([value]) => !studentLifecycleFilterOptions.some((option) => option.value === value))
                            .map(([value, label]) => ({ value, label })),
                        ]}
                        onChange={(value) => { setStudentStatusFilter(value); setStudentPage(1) }}
                      />
                      <BranchCourseFilterSelect
                        value={`${studentSortBy}:${studentSortOrder}`}
                        width={146}
                        ariaLabel="Sort students"
                        options={[
                          { value: 'createdAt:desc', label: 'Newest first' },
                          { value: 'createdAt:asc', label: 'Oldest first' },
                          { value: 'name:asc', label: 'Name A-Z' },
                          { value: 'name:desc', label: 'Name Z-A' },
                          { value: 'course:asc', label: 'Course A-Z' },
                          { value: 'status:asc', label: 'Status A-Z' },
                        ]}
                        onChange={(value) => {
                          const [sortBy, sortOrder] = value.split(':')
                          setStudentSortBy(sortBy)
                          setStudentSortOrder(sortOrder)
                          setStudentPage(1)
                        }}
                      />
                    </div>
                  </div>

<div className="branch-course-table-shell branch-students-table-shell">
  <table className="branch-course-table">
    <thead>
      <tr>
        <th>Student ID</th>
        <th>Courses</th>
        <th>Total Fee</th>
        <th>Paid</th>
        <th>Paid Progress</th>
        <th>Course Progress</th>
        <th>Course Completion</th>
        <th>Next Installment</th>
        <th>Due Date</th>
        <th>Status</th>
        <th>Action</th>
      </tr>
    </thead>

    <tbody>
      {isBranchStudentsLoading ||
      loadedBranchStudentScopeKey !== branchStudentScopeKey ||
      !isBranchAcademicProgressLoaded ||
      (!branchStudentScope.id && !branchStudentScope.branchCode) ? (
        Array.from({ length: BRANCH_STUDENTS_PER_PAGE }, (_, rowIndex) => (
          <tr key={`student-loading-${rowIndex}`} className="branch-student-loading-row" aria-hidden="true">
            {Array.from({ length: 11 }, (_, cellIndex) => (
              <td key={`student-loading-${rowIndex}-${cellIndex}`}><span /></td>
            ))}
          </tr>
        ))
      ) : visibleBranchStudents.length ? (
        visibleBranchStudents.map((stu) => {

          // -----------------------------
          // Installments (correct field: installmentSchedule)
          // -----------------------------
          const installments = Array.isArray(stu.installmentSchedule)
            ? stu.installmentSchedule
            : []

          const totalFee = Number(
            stu.finalFee ?? stu.courseAmount ?? stu.totalAmount ?? stu.afterDiscount ?? 0
          )

          const paidAmount = installments.length
            ? installments.reduce(
                (sum, inst) => sum + Number(inst.paidAmount ?? inst.amountPaid ?? 0),
                0,
              )
            : Number(stu.paidAmount ?? stu.totalPaid ?? stu.amountPaid ?? 0)

          const installmentProgress = getBranchStudentInstallmentProgress(stu)

          const nextInstallment = installments.find((installment) => {
            const installmentAmount = Number(installment.amount ?? installment.installmentAmount ?? 0)
            const installmentPaid = Number(installment.paidAmount ?? installment.amountPaid ?? 0)
            return installmentPaid < installmentAmount
          })

          const nextInstallmentAmount = nextInstallment
            ? Math.max(
                Number(nextInstallment.amount ?? nextInstallment.installmentAmount ?? 0) -
                  Number(nextInstallment.paidAmount ?? nextInstallment.amountPaid ?? 0),
                0,
              )
            : 0

          const nextDueDate = nextInstallment?.dueDate ?? nextInstallment?.date ?? null

// -----------------------------
// Payment Status
// Completed / Partial / Overdue / Upcoming
// -----------------------------
let paymentStatus

const hasPartialInstallment = installments.some((inst) => {
  const amount = Number(inst.amount ?? inst.installmentAmount ?? 0)
  const paid = Number(inst.paidAmount ?? inst.amountPaid ?? 0)
  return amount > 0 && paid > 0 && paid < amount
})

// Get today's date
const today = new Date()
today.setHours(0, 0, 0, 0)

// Get next due date
const dueDate = nextDueDate
  ? new Date(nextDueDate)
  : null

if (dueDate) {
  dueDate.setHours(0, 0, 0, 0)
}

const paidProgress = Number(installmentProgress.paidInstallmentPercentage) || 0

// Completed is based only on the displayed paid progress.
if (paidProgress >= 100) {
  paymentStatus = 'Completed'
} else if (
// -------------------------------------------------
// 1. OVERDUE
// Pending amount + due date passed
// -------------------------------------------------
  nextDueDate &&
  dueDate &&
  !Number.isNaN(dueDate.getTime()) &&
  dueDate < today
) {
  paymentStatus = 'Overdue'
} else if (hasPartialInstallment) {
  paymentStatus = 'Partially Paid'
} else {
  paymentStatus = 'Pending'
}

          const isStudentDiscontinued = Boolean(
            stu?.isDiscontinued
            || String(stu?.discontinuationStatus || '').trim().toUpperCase() === 'APPROVED'
            || String(stu?.status || stu?.recordStatus || stu?.studentStatus || '').trim().toUpperCase() === 'DISCONTINUED',
          )

          const formatFee = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`

          const formatDueDate = (date) => {
            if (!date) return '-'
            const parsedDate = new Date(date)
            if (Number.isNaN(parsedDate.getTime())) return '-'
            return parsedDate.toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          }

          const studentKeys = getBranchStudentLookupKeys(stu)
          const resolvedCourse = resolveBranchStudentCourse(stu, branchCourseCards)
          const matchedEntry = branchTodayWorkEntriesByStudent.get(studentKeys[0]) || null
          const effectiveCourse = resolvedCourse || (matchedEntry
            ? branchCourseCards.find((item) => String(item?.id || '').trim() === String(matchedEntry?.courseId || '').trim()) || null
            : null)
          const directCourseProgressSummary = effectiveCourse
            ? buildFacultyTodayWorkProgressSummary(facultyTodayWorkEntries, effectiveCourse, stu)
            : null
          const directCourseProgress = Number(directCourseProgressSummary?.courseProgress)
          const storedCourseProgress = Number(
            stu?.courseProgress ??
            stu?.courseCompletionPercentage ??
            stu?.progress ??
            NaN,
          )
          const activeCourseEnrollment = (Array.isArray(stu?.courseEnrollments) ? stu.courseEnrollments : [])
            .find((entry) => {
              const entryCourseId = String(entry?.courseId || entry?.id || entry?.course?.id || '').trim().toLowerCase()
              const entryCourseName = String(entry?.courseName || entry?.name || entry?.course?.name || '').trim().toLowerCase()
              const currentCourseId = String(stu?.courseId || resolvedCourse?.id || '').trim().toLowerCase()
              const currentCourseName = String(stu?.courseName || stu?.courseInterested || resolvedCourse?.name || '').trim().toLowerCase()
              const entryProgress = Number(entry?.courseProgress ?? entry?.courseCompletionPercentage ?? entry?.progress)
              return (
                String(entry?.status || entry?.recordStatus || '').trim().toUpperCase() === 'ACTIVE'
                || (!entry?.courseCompletedAt && !entry?.completedAt && Number.isFinite(entryProgress) && entryProgress < 100)
              )
                && ((currentCourseId && entryCourseId === currentCourseId)
                  || (currentCourseName && entryCourseName === currentCourseName))
            })
          const activeEnrollmentProgress = Number(
            activeCourseEnrollment?.courseProgress ??
            activeCourseEnrollment?.courseCompletionPercentage ??
            activeCourseEnrollment?.progress ??
            NaN,
          )
          const fallbackCourseProgress = studentKeys
            .map((key) => branchStudentCourseProgressByKey.get(key))
            .find((value) => Number.isFinite(value))
          const studentProgressValues = (
            Number.isFinite(activeEnrollmentProgress)
              ? [activeEnrollmentProgress]
              : [storedCourseProgress, directCourseProgress, fallbackCourseProgress]
          ).filter(Number.isFinite)
          const studentCourseProgress = studentProgressValues.length
            ? Math.min(100, Math.max(0, ...studentProgressValues))
            : (effectiveCourse ? 0 : null)
          const hasCourseProgress = Number.isFinite(studentCourseProgress)

          const enrollmentSource = Array.isArray(stu.courseEnrollments) && stu.courseEnrollments.length
            ? stu.courseEnrollments
            : Array.isArray(stu.courses) && stu.courses.length
              ? stu.courses
              : []
          const normalizedCourseEntries = [...new Map(enrollmentSource
            .filter((entry) => entry && typeof entry === 'object')
            .map((entry) => [
              String(entry.courseId || entry.id || entry.course?.id || '').trim() || String(entry.courseName || entry.name || ''),
              entry,
            ])).values()]
          if (!normalizedCourseEntries.length) {
            normalizedCourseEntries.push({
              courseId: stu.courseId,
              courseName: stu.courseName || stu.courseInterested || stu.course?.name,
              courseAmount: stu.courseAmount || stu.totalAmount || stu.afterDiscount,
              courseProgress: stu.courseProgress ?? stu.progress,
            })
          }

          if (normalizedCourseEntries.length > 1) {
            const isSequentialArrangement = String(stu.arrangementType || '').trim().toUpperCase() === 'SEQUENTIAL'
            const firstCourseId = String(stu.firstCourseId || normalizedCourseEntries[0]?.courseId || '').trim()
            const courseAmounts = normalizedCourseEntries.map((entry) => {
              const courseId = String(entry.courseId || entry.id || entry.course?.id || '').trim()
              const catalogCourse = branchCourseCards.find((course) => (
                (courseId && String(course.id) === courseId) ||
                String(course.courseCode || '').trim().toLowerCase() === String(entry.courseCode || '').trim().toLowerCase() ||
                String(course.name || '').trim().toLowerCase() === String(entry.courseName || entry.name || '').trim().toLowerCase()
              ))
              const isPendingSequentialCourse = isSequentialArrangement
                && courseId !== firstCourseId
                && String(entry.status || '').trim().toUpperCase() === 'PENDING'
              const configuredPaymentPlans = Array.isArray(catalogCourse?.paymentPlans)
                ? catalogCourse.paymentPlans
                : Array.isArray(catalogCourse?.paymentPlanSelections)
                  ? catalogCourse.paymentPlanSelections
                  : []
              const selectedPaymentPlan = configuredPaymentPlans.find((plan) => [plan?.id, plan?.templateId, plan?.paymentPlanId]
                .some((id) => String(id || '').trim() === String(entry.paymentPlanId || '').trim()))
              return {
                entry,
                courseId,
                catalogCourse,
                courseName: entry.courseName || entry.name || entry.course?.name || catalogCourse?.name || 'Course',
                courseCode: entry.courseCode || entry.course?.courseCode || catalogCourse?.courseCode || '',
                isPendingSequentialCourse,
                installmentCount: Math.max(0, Number(selectedPaymentPlan?.installmentCount || selectedPaymentPlan?.installments?.length || entry.installmentSchedule?.length || 0)),
                amount: isPendingSequentialCourse
                  ? 0
                  : Number(String(entry.finalCourseAmount ?? entry.totalCourseAmount ?? entry.courseAmount ?? entry.totalAmount ?? entry.afterDiscount ?? catalogCourse?.amount ?? 0).replace(/,/g, '')) || 0,
              }
            })
            const distributeAmount = (amount, weights) => {
              const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)
              let assigned = 0
              return weights.map((weight, index) => {
                const part = index === weights.length - 1
                  ? Math.max(Number(amount) - assigned, 0)
                  : Math.round((Number(amount) * weight) / Math.max(totalWeight, 1))
                assigned += part
                return part
              })
            }
            const paidByCourse = courseAmounts.map(() => 0)
            const installmentRowsByCourse = courseAmounts.map(() => [])
            const scheduledByCourse = courseAmounts.map(() => 0)
            const hasSequentialInstallmentCounts = isSequentialArrangement
              && courseAmounts.filter((item) => !item.isPendingSequentialCourse).every((item) => item.installmentCount > 0)
              && courseAmounts.filter((item) => !item.isPendingSequentialCourse).reduce((sum, item) => sum + item.installmentCount, 0) === installments.length

            const allocateSequentially = (amount, capacities) => {
              let remaining = Math.max(Number(amount) || 0, 0)
              return capacities.map((capacity) => {
                const allocated = Math.min(remaining, Math.max(capacity, 0))
                remaining -= allocated
                return allocated
              })
            }

            installments.forEach((installment, installmentIndex) => {
              const installmentAmount = Number(installment.amount ?? installment.installmentAmount ?? 0)
              const installmentPaid = Math.min(installmentAmount, Number(installment.paidAmount ?? installment.amountPaid ?? 0))
              const savedAllocations = Array.isArray(installment.courseAllocations) ? installment.courseAllocations : []
              const weights = courseAmounts.map((item) => {
                const savedAllocation = savedAllocations.find((allocation) => (
                  String(allocation.courseId || '').trim() === item.courseId ||
                  String(allocation.courseName || '').trim().toLowerCase() === item.courseName.trim().toLowerCase()
                ))
                return Number(savedAllocation?.allocatedAmount ?? savedAllocation?.amount ?? 0) || item.amount
              })
              let sequentialCourseIndex = -1
              if (hasSequentialInstallmentCounts) {
                let courseInstallmentOffset = installmentIndex
                sequentialCourseIndex = courseAmounts.findIndex((item) => {
                  if (item.isPendingSequentialCourse) return false
                  if (courseInstallmentOffset < item.installmentCount) return true
                  courseInstallmentOffset -= item.installmentCount
                  return false
                })
              }
              const allocatedAmounts = hasSequentialInstallmentCounts
                ? courseAmounts.map((_, index) => index === sequentialCourseIndex ? installmentAmount : 0)
                : savedAllocations.length
                ? courseAmounts.map((item, index) => {
                  const savedAllocation = savedAllocations.find((allocation) => (
                    String(allocation.courseId || '').trim() === item.courseId ||
                    String(allocation.courseName || '').trim().toLowerCase() === item.courseName.trim().toLowerCase()
                  ))
                  return Number(savedAllocation?.allocatedAmount ?? savedAllocation?.amount ?? 0) || distributeAmount(installmentAmount, weights)[index]
                })
                : isSequentialArrangement
                  ? allocateSequentially(installmentAmount, courseAmounts.map((item, index) => item.amount - scheduledByCourse[index]))
                  : distributeAmount(installmentAmount, courseAmounts.map((item) => item.amount))
              const paidAmounts = isSequentialArrangement
                ? hasSequentialInstallmentCounts
                  ? courseAmounts.map((_, index) => index === sequentialCourseIndex ? installmentPaid : 0)
                  : allocateSequentially(installmentPaid, allocatedAmounts)
                : distributeAmount(installmentPaid, weights)

              courseAmounts.forEach((item, index) => {
                const allocationAmount = allocatedAmounts[index]
                const allocationPaid = Math.min(allocationAmount, paidAmounts[index])
                scheduledByCourse[index] += allocationAmount
                paidByCourse[index] += allocationPaid
                if (isSequentialArrangement && allocationAmount <= 0) return
                const courseInstallmentNumber = isSequentialArrangement
                  ? installmentRowsByCourse[index].length + 1
                  : installment.installmentNumber || installment.number
                installmentRowsByCourse[index].push({
                  ...installment,
                  ...(isSequentialArrangement ? { paymentInstallmentNumber: installment.installmentNumber || installment.number } : {}),
                  ...(isSequentialArrangement ? {
                    installmentNumber: courseInstallmentNumber,
                    number: courseInstallmentNumber,
                  } : {}),
                  amount: allocationAmount,
                  paidAmount: allocationPaid,
                })
              })
            })

            const courseRows = courseAmounts.map((item, index) => {
              const primaryCourseId = String(stu.courseId || stu.course?.id || '').trim()
              const primaryCourseName = String(stu.courseName || stu.courseInterested || stu.course?.name || '').trim().toLowerCase()
              const isPrimaryCourse = (primaryCourseId && item.courseId === primaryCourseId) ||
                (!primaryCourseId && primaryCourseName && item.courseName.trim().toLowerCase() === primaryCourseName)
              const enrollmentSavedProgress = item.entry.courseProgress ?? item.entry.courseCompletionPercentage ?? item.entry.progress
              const primarySavedProgress = isPrimaryCourse
                ? stu.courseProgress ?? stu.courseCompletionPercentage ?? stu.progress
                : undefined
              const rawSavedProgress = enrollmentSavedProgress ?? primarySavedProgress
              const savedProgress = rawSavedProgress !== null && rawSavedProgress !== undefined && String(rawSavedProgress).trim() !== ''
                ? Number(rawSavedProgress)
                : Number.NaN
              const progressSummary = item.catalogCourse
                ? buildFacultyTodayWorkProgressSummary(facultyTodayWorkEntries, item.catalogCourse, {
                  ...stu,
                  courseId: item.courseId,
                  courseName: item.courseName,
                })
                : null
              const computedProgress = Number(progressSummary?.courseProgress)
              const courseWorkEntries = facultyTodayWorkEntries
                .filter((workEntry) => normalizeWorkStudentId(workEntry.courseId) === normalizeWorkStudentId(item.courseId)
                  && isFacultyWorkEntryForStudent(workEntry, {
                    ...stu,
                    courseId: item.courseId,
                    courseName: item.courseName,
                  }))
                .sort((left, right) => new Date(right?.createdAt || 0).getTime() - new Date(left?.createdAt || 0).getTime())
              const latestWorkEntryProgress = Number(courseWorkEntries[0]?.courseProgress)
              // Sequential course enrollment records may contain a default
              // courseProgress: 0 even after faculty has logged work for that
              // course. Prefer the course-specific work summary in that case
              // so a stale zero does not hide the faculty's progress. The
              // latest matching faculty entry is also a fallback when this
              // branch's course snapshot has no module structure to summarize.
              // Keep this aligned with the Faculty Students page: a
              // course-specific Today Work summary is authoritative, while
              // the persisted enrollment value is only a fallback. Taking
              // the maximum here lets stale saved 100% values override the
              // actual progress shown by Faculty.
              const progressValue = Number.isFinite(computedProgress)
                ? Math.min(100, Math.max(0, computedProgress))
                : Number.isFinite(latestWorkEntryProgress)
                  ? Math.min(100, Math.max(0, latestWorkEntryProgress))
                  : Number.isFinite(savedProgress)
                    ? Math.min(100, Math.max(0, savedProgress))
                    : 0
              const courseInstallments = installmentRowsByCourse[index]
              const nextCourseInstallment = courseInstallments.find((installment) => Number(installment.paidAmount || 0) < Number(installment.amount || 0))
              const nextCourseDueDate = nextCourseInstallment?.dueDate || nextCourseInstallment?.date || ''
              const coursePaidAmount = Math.min(item.amount, paidByCourse[index])
              const paidPercentage = item.amount > 0 ? Math.min(100, (coursePaidAmount / item.amount) * 100) : 0
              // A fully paid course is completed even when the next
              // sequential course is still pending or has not started.
              const isCoursePaymentCompleted = item.amount > 0 && (
                paidPercentage >= 100 || coursePaidAmount >= item.amount
              )
              const hasPartialPaidInstallment = courseInstallments.some((installment) => {
                const amount = Number(installment.amount ?? installment.installmentAmount ?? 0)
                const paid = Number(installment.paidAmount ?? installment.amountPaid ?? 0)
                return amount > 0 && paid > 0 && paid < amount
              })
              const isCourseDiscontinued = Boolean(
                isStudentDiscontinued
                || item.entry?.isDiscontinued
                || String(item.entry?.discontinuationStatus || '').trim().toUpperCase() === 'APPROVED'
                || String(item.entry?.status || item.entry?.recordStatus || item.entry?.studentStatus || '').trim().toUpperCase() === 'DISCONTINUED',
              )
              // The list API can retain an older IN_PROGRESS value after the
              // faculty progress and payment records are complete. Prefer the
              // effective row values, while still honoring an explicit test
              // result when it is available.
              // Course completion depends only on learning completion. Payment
              // status is displayed separately and must not block this label.
              const courseCompletionStatus = isCourseDiscontinued
                ? 'DISCONTINUED'
                : isCourseCompletionComplete(stu, item.courseId, item.courseName, progressValue, branchAcademicProgressByStudent, item.catalogCourse)
                  ? 'COMPLETED'
                  : 'IN_PROGRESS'
              const courseStatus = isCoursePaymentCompleted
                ? 'Completed'
                : nextCourseDueDate && new Date(`${String(nextCourseDueDate).slice(0, 10)}T00:00:00`) < today
                  ? 'Overdue'
                  : hasPartialPaidInstallment
                    ? 'Partially Paid'
                    : 'Pending'
              return { ...item, coursePaidAmount, paidPercentage, progressValue, courseCompletionStatus, courseIsDiscontinued: isCourseDiscontinued, nextCourseInstallment, nextCourseDueDate, courseStatus, rowInstallments: courseInstallments }
            })
            const completedCourseRows = courseRows.filter((courseRow) => courseRow.courseCompletionStatus === 'COMPLETED')
            if (isCourseCompletedFilter && !completedCourseRows.length) return null
            const displayCourseRows = isCourseCompletedFilter
              ? completedCourseRows
              : courseRows.filter((courseRow) => !['COMPLETED', 'DISCONTINUED'].includes(courseRow.courseCompletionStatus))
            if (!displayCourseRows.length) return null
            const coursesWithNextInstallment = displayCourseRows.filter((courseRow) => courseRow.nextCourseInstallment)
            const combinedNextInstallmentAmount = coursesWithNextInstallment.reduce((sum, courseRow) => (
              sum + Math.max(
                Number(courseRow.nextCourseInstallment.amount || 0) - Number(courseRow.nextCourseInstallment.paidAmount || 0),
                0,
              )
            ), 0)
            const combinedDueDates = coursesWithNextInstallment
              .map((courseRow) => courseRow.nextCourseDueDate)
              .filter((date) => date && !Number.isNaN(new Date(`${String(date).slice(0, 10)}T00:00:00`).getTime()))
              .sort((left, right) => new Date(`${String(left).slice(0, 10)}T00:00:00`) - new Date(`${String(right).slice(0, 10)}T00:00:00`))
            const combinedNextDueDate = combinedDueDates[0] || ''
            const combinedInstallmentNumbers = [...new Set(coursesWithNextInstallment.map((courseRow) => (
              String(courseRow.nextCourseInstallment.installmentNumber || courseRow.nextCourseInstallment.number || '').trim()
            )).filter(Boolean))]
            const combinedInstallmentLabel = coursesWithNextInstallment.length
              ? (combinedInstallmentNumbers.length === 1 ? `Installment ${combinedInstallmentNumbers[0]}` : 'Next installments')
              : ''
            const combinedCourseCountLabel = `· ${coursesWithNextInstallment.length} courses`
            const hasPartiallyPaidInstallment = displayCourseRows.some((courseRow) => (
              courseRow.rowInstallments.some((installment) => {
                const amount = Number(installment.amount ?? installment.installmentAmount ?? 0)
                const paid = Number(installment.paidAmount ?? installment.amountPaid ?? 0)
                return paid > 0 && paid < amount
              })
            ))
            const combinedPaymentStatus = displayCourseRows.every((courseRow) => courseRow.courseStatus === 'Completed')
              ? 'Completed'
              : displayCourseRows.some((courseRow) => courseRow.courseStatus === 'Overdue')
                ? 'Overdue'
                : hasPartiallyPaidInstallment
                  ? 'Partially Paid'
                  : 'Pending'

            return (
              <Fragment key={stu.studentId || stu.id}>
                {displayCourseRows.map((courseRow, index) => {
                  if (isCourseCompletedFilter && courseRow.courseCompletionStatus !== 'COMPLETED') return null
                  const courseActionMenuId = `${stu.studentId || stu.id}::${courseRow.courseId || index}`
                  return (
                  <tr
                    key={`${stu.studentId}-${courseRow.courseId || courseRow.courseName}`}
                    className="branch-student-row branch-student-course-row"
                    role="button"
                    tabIndex={0}
                    aria-label={`${stu.studentName || stu.studentId} - ${courseRow.courseName}`}
                    onClick={() => openStudentViewDrawer(stu)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        openStudentViewDrawer(stu)
                      }
                    }}
                  >
                    {index === 0 ? (
                      <td className="branch-student-id-cell branch-student-group-cell" rowSpan={displayCourseRows.length}>
                        <strong>{stu.studentId || '-'}</strong>
                        <span>{stu.studentName || '-'}</span>
                        <small>{displayCourseRows.length} Courses</small>
                      </td>
                    ) : null}
                    <td className="branch-student-course-group-cell">
                      <strong className="branch-student-course">{courseRow.courseName}</strong>
                      {courseRow.courseCode ? <small>{courseRow.courseCode}</small> : null}
                    </td>
                    <td><strong>{courseRow.isPendingSequentialCourse ? '-' : formatFee(courseRow.amount)}</strong></td>
                    <td><strong className="branch-student-paid-amount">{courseRow.isPendingSequentialCourse ? '-' : formatFee(courseRow.coursePaidAmount)}</strong></td>
                    <td>
                      {courseRow.isPendingSequentialCourse ? <span className="faculty-today-work-empty-label">-</span> : (
                        <div className="branch-student-paid-cell">
                          <span className="branch-student-paid-progress-label">{Math.round(courseRow.paidPercentage)}% Paid</span>
                          <div className="branch-student-paid-progress"><div className="branch-student-paid-progress-bar"><span className="branch-student-paid-progress-fill" style={{ width: `${courseRow.paidPercentage}%` }} /></div></div>
                        </div>
                      )}
                    </td>
                    <td>
                      {courseRow.isPendingSequentialCourse ? <span className="faculty-today-work-empty-label">-</span> : Number.isFinite(courseRow.progressValue) ? (
                        <div className="branch-student-paid-cell">
                          <span className="branch-student-paid-progress-label">{Math.round(courseRow.progressValue)}% Complete</span>
                          <div className="branch-student-paid-progress"><div className="branch-student-course-progress-bar"><span className="branch-student-course-progress-fill" style={{ width: `${courseRow.progressValue}%` }} /></div></div>
                        </div>
                      ) : <span className="faculty-today-work-empty-label">-</span>}
                    </td>
                    <td>
                      {courseRow.isPendingSequentialCourse ? <span className="faculty-today-work-empty-label">-</span> : (
                        <span className={`branch-student-payment-status ${courseRow.courseCompletionStatus.toLowerCase()}`}>
                          {courseRow.courseCompletionStatus === 'DISCONTINUED' ? 'Discontinued' : courseRow.courseCompletionStatus === 'COMPLETED' ? 'Course Completed' : 'In Progress'}
                        </span>
                      )}
                    </td>
                    {isSequentialArrangement ? (
                      <>
                        <td>
                          {isStudentDiscontinued ? <span className="branch-no-installment">-</span> : courseRow.nextCourseInstallment ? (
                            <div className="branch-next-installment">
                              <strong>{formatFee(Math.max(Number(courseRow.nextCourseInstallment.amount || 0) - Number(courseRow.nextCourseInstallment.paidAmount || 0), 0))}</strong>
                              <span>{`Installment ${courseRow.nextCourseInstallment.installmentNumber || courseRow.nextCourseInstallment.number || ''}`.trim()}</span>
                            </div>
                          ) : <span className="branch-no-installment">-</span>}
                        </td>
                        <td><span className="branch-student-due-date">{isStudentDiscontinued ? '-' : formatDueDate(courseRow.nextCourseDueDate)}</span></td>
                        <td>{isStudentDiscontinued
                          ? <span className="branch-no-installment">-</span>
                          : courseRow.isPendingSequentialCourse
                          ? <span className="faculty-today-work-empty-label">-</span>
                          : <span className={`branch-student-payment-status ${courseRow.courseStatus.toLowerCase()}`}>{courseRow.courseStatus}</span>}</td>
                      </>
                    ) : index === 0 ? (
                      <>
                        <td rowSpan={displayCourseRows.length}>
                          {isStudentDiscontinued ? <span className="branch-no-installment">-</span> : coursesWithNextInstallment.length ? (
                            <div className="branch-next-installment">
                              <strong>{formatFee(combinedNextInstallmentAmount)}</strong>
                              <span>{combinedInstallmentLabel}</span>
                              {coursesWithNextInstallment.length > 1 ? <span className="branch-next-installment-course-count">{combinedCourseCountLabel}</span> : null}
                            </div>
                          ) : <span className="branch-no-installment">-</span>}
                        </td>
                        <td rowSpan={displayCourseRows.length}><span className="branch-student-due-date">{isStudentDiscontinued ? '-' : formatDueDate(combinedNextDueDate)}</span></td>
                        <td rowSpan={displayCourseRows.length}><span className={isStudentDiscontinued ? 'branch-no-installment' : `branch-student-payment-status ${combinedPaymentStatus.toLowerCase()}`}>{isStudentDiscontinued ? '-' : combinedPaymentStatus}</span></td>
                      </>
                    ) : null}
                    {isSequentialArrangement && courseRow.isPendingSequentialCourse ? (
                      <td style={{ textAlign: 'center' }}><span className="faculty-today-work-empty-label">-</span></td>
                    ) : isSequentialArrangement || index === 0 ? (
                      <td {...(!isSequentialArrangement ? { rowSpan: displayCourseRows.length } : {})} style={{ textAlign: 'center' }}>
                        <div className={`branch-student-actions-cell ${studentActionMenuId === courseActionMenuId ? 'menu-open' : ''}`}>
                          <button
                            type="button"
                            className="branch-student-more-btn"
                            aria-label={`Actions for ${courseRow.courseName}`}
                            aria-haspopup="menu"
                            aria-expanded={studentActionMenuId === courseActionMenuId}
                            onClick={(event) => {
                              event.stopPropagation()
                              if (studentActionMenuId === courseActionMenuId) {
                                setStudentActionMenuId('')
                                setStudentActionMenuPosition({ top: 0, left: 0 })
                              } else {
                                setStudentActionMenuId(courseActionMenuId)
                                openStudentActionMenu(event.currentTarget)
                              }
                            }}
                          >
                            <span className="branch-student-more-dots" aria-hidden="true"><span /><span /><span /></span>
                          </button>
                        </div>
                        {studentActionMenuId === courseActionMenuId && studentActionMenuPosition && typeof document !== 'undefined'
                          ? createPortal(
                            <div
                              ref={studentActionMenuRef}
                              className="branch-student-actions-menu"
                              role="menu"
                              aria-label={`Actions for ${courseRow.courseName}`}
                              style={{ position: 'fixed', top: `${studentActionMenuPosition.top}px`, left: `${studentActionMenuPosition.left}px`, zIndex: 999999, display: 'block' }}
                              onClick={(event) => event.stopPropagation()}
                            >
                              <button type="button" role="menuitem" onClick={(event) => { event.preventDefault(); event.stopPropagation(); setStudentActionMenuId(''); setStudentActionMenuPosition({ top: 0, left: 0 }); openStudentViewDrawer(stu) }}><Eye size={15} /><span>View</span></button>
                              <button type="button" role="menuitem" onClick={() => { setStudentActionMenuId(''); setStudentActionMenuPosition({ top: 0, left: 0 }); setAttendanceReportTarget({ mode: 'student', record: stu, courseId: isSequentialArrangement ? courseRow.courseId : '' }) }}><Download size={15} /><span>Download Attendance</span></button>
                              <button type="button" role="menuitem" onClick={() => { setStudentActionMenuId(''); setStudentActionMenuPosition({ top: 0, left: 0 }); openEditStudentForm({ ...stu }) }}><Pencil size={15} /><span>Edit</span></button>
                              <button type="button" role="menuitem" onClick={() => { setStudentActionMenuId(''); setStudentActionMenuPosition({ top: 0, left: 0 }); openRecordPaymentConfirmation(stu, isSequentialArrangement ? courseRow : null) }}><Wallet size={15} /><span>Record Payment</span></button>
                              <button type="button" className="is-danger" role="menuitem" onClick={() => { setStudentActionMenuId(''); setStudentActionMenuPosition({ top: 0, left: 0 }); setStudentDeleteTarget({ ...stu }) }}><Trash2 size={15} /><span>Delete</span></button>
                            </div>,
                            document.body,
                          )
                          : null}
                      </td>
                    ) : null}
                  </tr>
                  )
                })}
              </Fragment>
            )
          }

          const singleCourseCompleted = !isStudentDiscontinued
            && isCourseCompletionComplete(stu, stu.courseId, stu.courseName || stu.courseInterested, studentCourseProgress, branchAcademicProgressByStudent, effectiveCourse)
            
          if (isCourseCompletedFilter && !singleCourseCompleted) return null
          const batchFreezeActive = isBatchFreezeActiveForStudent(stu, branchBatchGroups)
          if (!isCourseCompletedFilter && !batchFreezeActive && (isStudentDiscontinued || singleCourseCompleted || isCompletedStudentReportRecord(stu))) return null

          return (
            <tr
              key={stu.studentId}
              className="branch-student-row"
              role="button"
              tabIndex={0}
              aria-label={`View details for ${stu.studentName || stu.studentId || 'student'}`}
              onClick={() => openStudentViewDrawer(stu)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  openStudentViewDrawer(stu)
                }
              }}
            >
              <td className="branch-student-id-cell branch-student-group-cell">
                <strong>{stu.studentId || '-'}</strong>
                <div className="branch-student-name-with-status">
                  <span>{stu.studentName || '-'}</span>
                </div>
              </td>
              <td>
                <span className="branch-student-course">
                  {stu.courseName || stu.courseInterested || stu.course?.name || '-'}
                </span>
              </td>
              <td><strong>{formatFee(totalFee)}</strong></td>
              <td><strong className="branch-student-paid-amount">{formatFee(paidAmount)}</strong></td>
              <td>
                <div className="branch-student-paid-cell">
                  <div className="branch-student-paid-progress">
                    <div className="branch-student-paid-progress-bar" aria-hidden="true">
                      <span
                        className="branch-student-paid-progress-fill"
                        style={{ width: `${installmentProgress.paidInstallmentPercentage}%` }}
                      />
                    </div>
                    <span className="branch-student-paid-progress-label">
                      {formatPaidPercentage(installmentProgress.paidInstallmentPercentage)}% Paid
                    </span>
                  </div>
                </div>
              </td>
              <td>
                {hasCourseProgress ? (
                    <div className="branch-student-paid-cell">
                      <span className="branch-student-course-progress-amount">
                        {Math.round(studentCourseProgress)}%
                      </span>
                      <div className="branch-student-paid-progress">
                        <div className="branch-student-course-progress-bar" aria-hidden="true">
                          <span
                            className="branch-student-course-progress-fill"
                            style={{ width: `${studentCourseProgress}%` }}
                          />
                        </div>
                        <span className="branch-student-paid-progress-label">
                          {Math.round(studentCourseProgress)}% Complete
                        </span>
                      </div>
                    </div>
                  ) : (
                    <span className="faculty-today-work-empty-label">-</span>
                  )
                }
              </td>
              <td>
                {(() => {
                  const isCompleted = isCourseCompletionComplete(stu, stu.courseId, stu.courseName || stu.courseInterested, studentCourseProgress, branchAcademicProgressByStudent, effectiveCourse)
                  const completionStatus = isStudentDiscontinued ? 'DISCONTINUED' : isCompleted ? 'COMPLETED' : 'IN_PROGRESS'
                  return (
                    <span className={`branch-student-payment-status ${completionStatus.toLowerCase()}`}>
                      {completionStatus === 'DISCONTINUED' ? 'Discontinued' : isCompleted ? 'Course Completed' : 'In Progress'}
                    </span>
                  )
                })()}
              </td>
              <td>
                {isStudentDiscontinued ? (
                  <span className="branch-no-installment">-</span>
                ) : nextInstallment ? (
                  <div className="branch-next-installment">
                    <strong>{formatFee(nextInstallmentAmount)}</strong>
                    <span>
                      Installment {nextInstallment.installmentNumber || nextInstallment.number || ''}
                    </span>
                  </div>
                ) : (
                  <span className="branch-no-installment">-</span>
                )}
              </td>
              <td>
                <span className="branch-student-due-date">
                  {isStudentDiscontinued ? '-' : formatDueDate(nextDueDate)}
                </span>
              </td>
              <td>
                <span className={isStudentDiscontinued ? 'branch-no-installment' : `branch-student-payment-status ${paymentStatus
                  .toLowerCase()
                  .replace(/\s+/g, '-')}`}>
                  {isStudentDiscontinued ? '-' : paymentStatus}
                </span>
              </td>

              {/* Action */}
              <td style={{ textAlign: 'center' }}>
                <div
                  className={`branch-student-actions-cell ${studentActionMenuId === stu.studentId ? 'menu-open' : ''}`}
                >
                  <button
                    type="button"
                    className="branch-student-more-btn"
                    aria-label="Student actions"
                    aria-haspopup="menu"
                    aria-expanded={studentActionMenuId === stu.studentId}
                    onMouseEnter={(e) => {
                      enterStudentActionMenuArea()
                      openStudentActionMenu(e.currentTarget)
                      setStudentActionMenuId(stu.studentId)
                    }}
                    onMouseLeave={() => {
                      leaveStudentActionMenuArea()
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (studentActionMenuId === stu.studentId) {
                        if (studentActionMenuCloseTimerRef.current) {
                          clearTimeout(studentActionMenuCloseTimerRef.current)
                        }
                        setStudentActionMenuId('')
                        setStudentActionMenuPosition({ top: 0, left: 0 })
                      } else {
                        if (studentActionMenuCloseTimerRef.current) {
                          clearTimeout(studentActionMenuCloseTimerRef.current)
                        }
                        setStudentActionMenuId(stu.studentId)
                        openStudentActionMenu(e.currentTarget)
                      }
                    }}
                  >
                    <span className="branch-student-more-dots" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                  </button>

                </div>
                {studentActionMenuId === stu.studentId && studentActionMenuPosition && typeof document !== 'undefined'
                  ? createPortal(
                    <div
                      ref={studentActionMenuRef}
                      className="branch-student-actions-menu"
                      role="menu"
                      aria-label="Student actions"
                      style={{
                        position: 'fixed',
                        top: `${studentActionMenuPosition.top}px`,
                        left: `${studentActionMenuPosition.left}px`,
                        zIndex: 999999,
                      display: 'block',
                      }}
                      onMouseEnter={() => {
                        enterStudentActionMenuArea()
                      }}
                      onMouseLeave={() => {
                        leaveStudentActionMenuArea()
                      }}
                      onClick={(event) => event.stopPropagation()}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={(event) => {
                          event.preventDefault()
                          event.stopPropagation()
                          setStudentActionMenuId('')
                          setStudentActionMenuPosition({ top: 0, left: 0 })
                          openStudentViewDrawer(stu)
                        }}
                      >
                        <Eye size={15} />
                        <span>View</span>
                      </button>

                      <button type="button" role="menuitem" onClick={() => { setStudentActionMenuId(''); setStudentActionMenuPosition({ top: 0, left: 0 }); setAttendanceReportTarget({ mode: 'student', record: stu }) }}>
                        <Download size={15} />
                        <span>Download Attendance</span>
                      </button>

                      {/* <button
                        type="button"
                        role="menuitem"
                        onClick={() => openStudentPaymentDetails(stu)}
                      >
                        <Eye size={15} />
                        <span>View Payment Details</span>
                      </button> */}

                      <button
                        type="button"
                        role="menuitem"
                        disabled={isStudentDiscontinued}
                        onClick={() => {
                          setStudentActionMenuId('')
                          setStudentActionMenuPosition({ top: 0, left: 0 })
                          openEditStudentForm({ ...stu })
                        }}
                      >
                        <Pencil size={15} />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        disabled={isStudentDiscontinued}
                        onClick={() => {
                          setStudentActionMenuId('')
                          setStudentActionMenuPosition({ top: 0, left: 0 })
                          openRecordPaymentConfirmation(stu)
                        }}
                      >
                        <Wallet size={15} />
                        <span>Record Payment</span>
                      </button>

                      <button
                        type="button"
                        className="is-danger"
                        role="menuitem"
                        onClick={() => {
                          setStudentActionMenuId('')
                          setStudentActionMenuPosition({ top: 0, left: 0 })
                          setStudentDeleteTarget({ ...stu })
                        }}
                      >
                        <Trash2 size={15} />
                        <span>Delete</span>
                      </button>
                    </div>,
                    document.body,
                  )
                  : null}
              </td>
            </tr>
          )
        })
      ) : (
        <tr>
          <td colSpan="10" className="branch-course-empty-state">
            {appliedStudentSearchTerm || studentCourseFilter !== 'all' || studentStatusFilter !== 'all'
              ? 'No students match the selected search or filters.'
              : 'No students yet. Use + Add Student to add the first one.'}
          </td>
        </tr>
      )}
    </tbody>
  </table>
</div>
                  {totalStudentPages > 1 ? (
                    <div className="branch-course-pagination">
                      <button
                        type="button"
                        className="branch-course-pagination-button"
                        onClick={() => setStudentPage((c) => Math.max(1, c - 1))}
                        disabled={safeStudentPage === 1}
                      >
                        Prev
                      </button>
                      <div className="branch-course-pagination-pages" role="navigation" aria-label="Student pagination">
                        {getPageNumberWindow(totalStudentPages, safeStudentPage, 2).map((pg) => (
                          <button
                            key={pg}
                            type="button"
                            className={`branch-course-pagination-page ${pg === safeStudentPage ? 'is-active' : ''}`.trim()}
                            onClick={() => setStudentPage(pg)}
                            aria-current={pg === safeStudentPage ? 'page' : undefined}
                          >
                            {pg}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="branch-course-pagination-button"
                        onClick={() => setStudentPage((c) => Math.min(totalStudentPages, c + 1))}
                        disabled={safeStudentPage === totalStudentPages}
                      >
                        Next
                      </button>
                    </div>
                  ) : null}
                </BranchDashboardSection>
              ) : null}

              {activeSection === 'course-import' ? (
                <CourseExcelUpload
                  pageMode
                  latestCourseCode={latestBranchCourseCode}
                  branchCourses={branchCourseCards}
                  onClose={() => goToBranchSection('courses')}
                  onImported={async () => {
                    clearBranchCourseListCache()
                    setCourseSearchTerm('')
                    setAppliedCourseSearchTerm('')
                    setCourseStatusFilter('all')
                    setCourseTypeFilter('all')
                    setBranchCoursePage(1)
                    await loadBranchCourses()
                  }}
                  onView={openViewCourseDrawer}
                />
              ) : null}

              {activeSection === 'courses' ? (
                <BranchDashboardSection
                  title="Courses"
                  description="Add a course and the saved data will appear in the table below with every field from the form."
                  actions={(
                    <>
                      <CourseExcelExport courses={branchCourseCards} />
                      <button
                        type="button"
                        className="button button-solid"
                        onClick={openAddCourseModal}
                      >
                        + Add Course
                      </button>

                      <CourseExcelUpload
                        latestCourseCode={latestBranchCourseCode}
                        branchCourses={branchCourseCards}
                        onStart={() => goToBranchSection('course-import')}
                        onImported={async () => {
                          clearBranchCourseListCache()
                          setCourseSearchTerm('')
                          setAppliedCourseSearchTerm('')
                          setCourseStatusFilter('all')
                          setCourseTypeFilter('all')
                          setBranchCoursePage(1)
                          await loadBranchCourses()
                        }}
                        onView={openViewCourseDrawer}
                      />
                      <div className="branch-dashboard-section-summary">
                        <span>Saved courses:</span>
                        <strong>{filteredBranchCourseCards.length}</strong>
                      </div>
                    </>
                  )}
                >
                  <div className="faculty-search-filter-bar" style={{ marginBottom: '16px' }}>
                    <div
                      className="faculty-search-wrapper"
                      style={{
                        display: 'flex',
                        gap: '8px',
                        width: '370px',
                      }}
                    >
                      <input
                        type="text"
                        placeholder="Search Courses"
                        value={courseSearchTerm}
                        onChange={(e) => {
                          const nextValue = e.target.value
                          setCourseSearchTerm(nextValue)
                          if (!nextValue.trim() && appliedCourseSearchTerm) {
                            setAppliedCourseSearchTerm('')
                            setBranchCoursePage(1)
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            setAppliedCourseSearchTerm(courseSearchTerm.trim())
                            setBranchCoursePage(1)
                          }
                        }}
                        className="faculty-search-input"
                        style={{
                          flex: 1,
                          minWidth: 0,
                        }}
                      />

                      <button
                        type="button"
                        className="button button-solid"
                        onClick={() => {
                          setAppliedCourseSearchTerm(courseSearchTerm.trim())
                          setBranchCoursePage(1)
                        }}
                        style={{
                          height: '46px',
                          padding: '0 20px',
                          whiteSpace: 'nowrap',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        Search
                      </button>
                    </div>
                    <div className="branch-course-filter-controls">
                      <BranchCourseFilterSelect
                        value={courseStatusFilter}
                        onChange={setCourseStatusFilter}
                        ariaLabel="Filter courses by status"
                        width={142}
                        options={[
                          { value: 'all', label: 'All statuses' },
                          { value: 'active', label: 'Active' },
                          { value: 'inactive', label: 'Inactive' },
                        ]}
                      />
                      <BranchCourseFilterSelect
                        value={courseTypeFilter}
                        onChange={setCourseTypeFilter}
                        ariaLabel="Filter courses by type"
                        width={132}
                        options={[
                          { value: 'all', label: 'All types' },
                          ...courseTypeOptions.map((type) => ({ value: type.toLowerCase(), label: type })),
                        ]}
                      />
                      <BranchCourseFilterSelect
                        value={`${courseSortBy}:${courseSortOrder}`}
                        onChange={(nextValue) => {
                          const [nextSortBy, nextSortOrder] = nextValue.split(':')
                          setCourseSortBy(nextSortBy)
                          setCourseSortOrder(nextSortOrder)
                        }}
                        ariaLabel="Sort courses"
                        width={150}
                        options={[
                          { value: 'createdAt:desc', label: 'Newest first' },
                          { value: 'createdAt:asc', label: 'Oldest first' },
                          { value: 'name:asc', label: 'Name A-Z' },
                          { value: 'name:desc', label: 'Name Z-A' },
                          { value: 'courseCode:asc', label: 'Course code A-Z' },
                          { value: 'fee:desc', label: 'Fee high-low' },
                          { value: 'fee:asc', label: 'Fee low-high' },
                        ]}
                      />
                    </div>
                  </div>
                  <div className="branch-course-table-shell branch-courses-table-shell">
                    <table
                      className={`branch-course-table ${visibleBranchCourses.length ? '' : 'is-empty'} ${isBranchCoursesLoading ? 'is-loading' : ''}`.trim()}
                      aria-busy={isBranchCoursesLoading}
                      aria-label={isBranchCoursesLoading ? 'Loading courses' : 'Courses'}
                    >
                      <thead>
                        <tr>
                          <th>S.No</th>
                          <th>Course Code</th>
                          <th>Course Name</th>
                          {/* <th>Mode</th>
                          <th>Duration</th>
                          <th>Hours</th> */}
                          {/* <th>Standard Fee</th>
                          <th>Registration Fee</th>
                          <th>Discount</th> */}
                          <th>Final Fee</th>

                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {isBranchCoursesLoading ? (
                          Array.from({ length: 5 }, (_, rowIndex) => (
                            <tr key={`course-loading-${rowIndex}`} className="branch-management-skeleton-row" aria-hidden="true">
                              {Array.from({ length: 5 }, (_, cellIndex) => <td key={`course-loading-${rowIndex}-${cellIndex}`}><span /></td>)}
                            </tr>
                          ))
                        ) : visibleBranchCourses.length ? (
                          visibleBranchCourses.map((course, index) => {
                            const normalizedStatus = String(course.status || 'Active').toLowerCase()
                            const statusTone = normalizedStatus === 'active' ? 'is-active' : normalizedStatus === 'inactive' ? 'is-inactive' : ''
                            const absoluteIndex = (safeBranchCoursePage - 1) * BRANCH_COURSES_PER_PAGE + index + 1

                            return (
                              <tr
                                key={course.id}
                                onClick={() => openViewCourseDrawer(course)}
                                className="branch-course-clickable-row"
                              >
                                <td>{absoluteIndex}</td>
                                <td>
                                  <div className="branch-course-code-cell">
                                    <span
                                      className={`branch-course-status-badge ${statusTone}`.trim()}
                                      aria-label={`Course status ${course.status || 'Active'}`}
                                      role="img"
                                      tabIndex="0"
                                    >
                                      <span className="branch-course-status-dot" aria-hidden="true" />
                                      <span className={`branch-course-status-tooltip ${statusTone}`.trim()} role="tooltip">
                                        {course.status || 'Active'}
                                      </span>
                                    </span>
                                    <strong>{course.courseCode || '-'}</strong>
                                  </div>
                                </td>
                                <td>
                                  <strong className="branch-course-name">{course.name || '-'}</strong>
                                </td>
                                {/* <td>{course.mode || '-'}</td>
                                <td>{course.duration ? `${course.duration} month${course.duration === '1' ? '' : 's'}` : '-'}</td>
                                <td>{course.hours ? `${course.hours} hour${course.hours === '1' ? '' : 's'}` : '-'}</td> */}
                                {/* <td>{formatBranchCourseAmount(course.actualFees)}</td>
                                <td>{formatBranchCourseAmount(course.registrationFees)}</td>
                                <td>{formatBranchCourseAmount(course.discount || '0')}</td> */}
                                <td>{formatBranchCourseFinalFee(course)}</td>

                                <td onClick={(event) => event.stopPropagation()}>
                                  <div className="branch-course-actions-wrap">
                                    <button
                                      type="button"
                                      className="branch-course-actions-button"
                                      aria-label={`Course actions for ${course.name || course.courseCode || 'course'}`}
                                      aria-haspopup="menu"
                                      aria-expanded={openCourseActionMenuId === course.id}
                                      onMouseEnter={(e) => {
                                        if (courseActionCloseTimer.current) {
                                          clearTimeout(courseActionCloseTimer.current)
                                        }
                                        setOpenCourseActionMenuId(course.id)
                                        openCourseActionMenu(e.currentTarget)
                                      }}
                                      onMouseLeave={() => {
                                        courseActionCloseTimer.current = setTimeout(() => {
                                          setOpenCourseActionMenuId('')
                                          setCourseActionMenuPosition({ top: 0, left: 0 })
                                        }, 200)
                                      }}
                                      onClick={(e) => {
                                        if (openCourseActionMenuId === course.id) {
                                          setOpenCourseActionMenuId('')
                                          setCourseActionMenuPosition({ top: 0, left: 0 })
                                        } else {
                                          setOpenCourseActionMenuId(course.id)
                                          openCourseActionMenu(e.currentTarget)
                                        }
                                      }}
                                    >
                                      <MoreVertical size={16} strokeWidth={2.2} aria-hidden="true" focusable="false" />
                                    </button>

                                    {openCourseActionMenuId === course.id && courseActionMenuPosition && typeof document !== 'undefined'
                                      ? createPortal(
                                        <div
                                          className="branch-course-actions-menu"
                                          role="menu"
                                          aria-label="Course actions"
                                          style={{
                                            position: 'fixed',
                                            top: `${courseActionMenuPosition.top}px`,
                                            left: `${courseActionMenuPosition.left}px`,
                                            zIndex: 999999,
                                          }}
                                          onMouseEnter={() => {
                                            if (courseActionCloseTimer.current) {
                                              clearTimeout(courseActionCloseTimer.current)
                                            }
                                          }}
                                          onMouseLeave={() => {
                                            courseActionCloseTimer.current = setTimeout(() => {
                                              setOpenCourseActionMenuId('')
                                              setCourseActionMenuPosition({ top: 0, left: 0 })
                                            }, 200)
                                          }}
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <button
                                            type="button"
                                            className="branch-course-actions-menu-item"
                                            onClick={() => {
                                              openViewCourseDrawer(course);
                                              setOpenCourseActionMenuId('');
                                              setCourseActionMenuPosition({ top: 0, left: 0 });
                                            }}
                                            role="menuitem"
                                          >
                                            <Eye size={16} />
                                            <span>View</span>
                                          </button>

                                          <button
                                            type="button"
                                            className="branch-course-actions-menu-item"
                                            onClick={() => {
                                              openEditCourseModal(course);
                                              setOpenCourseActionMenuId('');
                                              setCourseActionMenuPosition({ top: 0, left: 0 });
                                            }}
                                            role="menuitem"
                                          >
                                            <Pencil size={16} />
                                            <span>Edit</span>
                                          </button>

                                          <button
                                            type="button"
                                            className="branch-course-actions-menu-item is-danger"
                                            onClick={() => {
                                              openDeleteCourseConfirm(course);
                                              setOpenCourseActionMenuId('');
                                              setCourseActionMenuPosition({ top: 0, left: 0 });
                                            }}
                                            role="menuitem"
                                          >
                                            <Trash2 size={16} />
                                            <span>Delete</span>
                                          </button>
                                        </div>,
                                        document.body
                                      )
                                      : null}
                                  </div>
                                </td>
                              </tr>
                            )
                          })
                        ) : (
                          <tr>
                            <td colSpan="5" className="branch-course-empty-state">
                              {appliedCourseSearchTerm || courseStatusFilter !== 'all' || courseTypeFilter !== 'all'
                                ? 'No courses found for the selected search and filters.'
                                : 'No courses saved yet. Use Add Course to create the first one.'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {filteredBranchCourseCards.length > BRANCH_COURSES_PER_PAGE ? (
                    <div className="branch-course-pagination">
                      <button
                        type="button"
                        className="branch-course-pagination-button"
                        onClick={() => setBranchCoursePage((current) => Math.max(1, current - 1))}
                        disabled={safeBranchCoursePage === 1}
                      >
                        Prev
                      </button>

                      <div className="branch-course-pagination-pages" role="navigation" aria-label="Course pagination">
                        {getPageNumberWindow(totalBranchCoursePages, safeBranchCoursePage, 2).map((page) => (
                          <button
                            key={page}
                            type="button"
                            className={`branch-course-pagination-page ${page === safeBranchCoursePage ? 'is-active' : ''}`.trim()}
                            onClick={() => setBranchCoursePage(page)}
                            aria-current={page === safeBranchCoursePage ? 'page' : undefined}
                          >
                            {page}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="branch-course-pagination-button"
                        onClick={() => setBranchCoursePage((current) => Math.min(totalBranchCoursePages, current + 1))}
                        disabled={safeBranchCoursePage === totalBranchCoursePages}
                      >
                        Next
                      </button>
                    </div>
                  ) : null}
                </BranchDashboardSection>
              ) : null}

{activeSection === 'installments' ? (
  <BranchInstallmentTemplatesPage />
) : null}

{activeSection === 'batches' ? (
  <BranchBatchManagementSection
    branchId={branchProfile?.id || branchProfile?.branchId || branchData?.id || branchData?.branchId || ''}
    branchCode={branchProfile?.branchId || branchProfile?.branchCode || branchData?.branchId || branchData?.branchCode || ''}
    branchCourses={branchCourseCards}
    branchFacultyRecords={branchFacultyRecords}
    facultyList={facultyList}
    branchStudents={operationalBranchStudents}
    facultyTodayWorkEntries={facultyTodayWorkEntries}
    onDownloadAttendance={(batch) => setAttendanceReportTarget({ mode: 'batch', record: batch })}
  />
) : null}

{activeSection === 'payments' ? (

  recordPaymentStudent ? (

    // =====================================================
    // RECORD PAYMENT
    // =====================================================

    <BranchDashboardSection
      title="Record Payment"
      description={
        recordPaymentStudent?.studentName
          ? `Recording payment for ${recordPaymentStudent.studentName}.`
          : 'Enter the student ID to load payment details.'
      }
      actions={(
        <button
          type="button"
          className="button button-ghost"
          onClick={resetPaymentsView}
        >
          <ArrowLeft size={16} strokeWidth={2.2} aria-hidden="true" />
          Back to Payments
        </button>
      )}
    >
      <RecordPayment
        key={`${recordPaymentStudent?.id || ''}-${recordPaymentStudent?.studentId || ''}-${recordPaymentStudent?.studentName || recordPaymentStudent?.name || ''}`}
        student={recordPaymentStudent}
        students={operationalBranchStudents}
        branchProfile={branchProfile}
        branchAdminName={branchAdminDisplay}
        onClose={() => {
          resetPaymentsView();
          void reloadBranchStudents();
        }}
      />
    </BranchDashboardSection>

  ) : showPaymentHistory ? (

    // =====================================================
    // FULL PAYMENT HISTORY
    // =====================================================

    <BranchDashboardSection
      title="Payment History"
      description="View and manage all student payment transactions."
      actions={(
        <button
          type="button"
          className="button button-ghost"
          style={{
            marginRight: '16px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            whiteSpace: 'nowrap',
          }}
          onClick={() => setShowPaymentHistory(false)}
        >
          <ArrowLeft size={16} strokeWidth={2.2} aria-hidden="true" />
          Back to Payments
        </button>
      )}
    >

      <div className="payment-history-page">

        {/* =====================================================
            SEARCH + FILTERS
        ===================================================== */}

        <div
          className="faculty-search-filter-bar"
          style={{
            marginBottom: '18px',
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >

          {/* SEARCH */}
          <div
            className="faculty-search-wrapper"
            style={{
              display: 'flex',
              gap: '8px',
              width: '320px',
            }}
          >
            <input
              type="text"
              placeholder="Search student, ID or course"
              value={paymentHistorySearch}
              onChange={(e) => setPaymentHistorySearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setAppliedPaymentHistorySearch(paymentHistorySearch.trim())
                  setPaymentHistoryPage(1)
                }
              }}
              className="faculty-search-input"
              style={{
                flex: 1,
                minWidth: 0,
              }}
            />
            <button
              type="button"
              className="button button-solid payment-history-search-button"
              onClick={() => {
                setAppliedPaymentHistorySearch(paymentHistorySearch.trim())
                setPaymentHistoryPage(1)
              }}
            >
              Search
            </button>
          </div>

          {/* DATE */}
          <input
            type="date"
            value={paymentHistoryDate}
            onChange={(e) =>
              setPaymentHistoryDate(e.target.value)
            }
            style={{
              height: '46px',
              padding: '0 12px',
              borderRadius: '8px',
              border: '1px solid #d1d5db',
            }}
          />

          <BranchCourseFilterSelect
            value={paymentModeFilter}
            width={180}
            ariaLabel="Filter payment history by payment mode"
            options={paymentModeFilterOptions.map((mode) => ({
              value: mode,
              label: mode === 'all' ? 'All Payment Modes' : mode,
            }))}
            onChange={(value) => {
              setPaymentModeFilter(value)
              setPaymentHistoryPage(1)
            }}
          />

        </div>

        {activePaymentHistoryActionRecord && paymentHistoryActionMenuId && typeof document !== 'undefined'
          ? createPortal(
            <div
              ref={paymentHistoryActionMenuRef}
              className="payment-history-actions-menu"
              role="menu"
              aria-label="Payment actions"
              style={{
                position: 'fixed',
                top: `${paymentHistoryActionMenuPosition.top}px`,
                left: `${paymentHistoryActionMenuPosition.left}px`,
                zIndex: 999999,
                display: 'block',
              }}
              onMouseEnter={() => {
                if (paymentHistoryActionCloseTimerRef.current) {
                  clearTimeout(paymentHistoryActionCloseTimerRef.current)
                }
              }}
              onMouseLeave={() => {
                paymentHistoryActionCloseTimerRef.current = setTimeout(() => {
                  setPaymentHistoryActionMenuId('')
                  setPaymentHistoryActionMenuPosition({ top: 0, left: 0 })
                }, 180)
              }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="payment-history-actions-menu-item"
                role="menuitem"
                onClick={() => {
                  setPaymentHistoryActionMenuId('')
                  setPaymentHistoryActionMenuPosition({ top: 0, left: 0 })
                  setSelectedPaymentHistory(activePaymentHistoryActionRecord)
                }}
              >
                View
              </button>
              <button
                type="button"
                className="payment-history-actions-menu-item"
                role="menuitem"
                onClick={(event) => {
                  setPaymentHistoryActionMenuId('')
                  setPaymentHistoryActionMenuPosition({ top: 0, left: 0 })
                  handleOpenBranchLedger(event, activePaymentHistoryActionRecord)
                }}
              >
                Ledger
              </button>
            </div>,
            document.body,
          )
          : null}


        {/* =====================================================
            QUICK FILTERS
        ===================================================== */}

        <div
          style={{
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap',
            marginBottom: '24px',
          }}
        >

          {[
            ['all', 'All'],
            ['today', 'Today'],
            ['week', 'This Week'],
          ].map(([value, label]) => (

            <button
              key={value}
              type="button"
              className={
                paymentHistoryFilter === value
                  ? 'button button-solid'
                  : 'button button-ghost'
              }
              onClick={() =>
                setPaymentHistoryFilter(value)
              }
            >
              {label}
            </button>

          ))}

        </div>


        {/* =====================================================
            PAYMENT HISTORY TABLE
        ===================================================== */}

        <div className="branch-course-table-shell">

          <table className="branch-course-table">

            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student</th>
                <th>Course</th>
                <th>Amount</th>
                <th>Payment Mode</th>
                <th>Payment Date</th>
                {/* <th>Receipt</th> */}
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {isPaymentHistoryLoading ? (
                Array.from({ length: 5 }, (_, rowIndex) => (
                  <tr key={`payment-history-loading-${rowIndex}`} className="payment-history-skeleton-row" aria-hidden="true">
                    {Array.from({ length: 7 }, (_, cellIndex) => <td key={cellIndex}><span className={`payment-history-skeleton-cell cell-${cellIndex}`} /></td>)}
                  </tr>
                ))
              ) : visiblePaymentHistoryRecords.length ? (
                visiblePaymentHistoryRecords.map((record) => (
                  <tr
                    key={record.id}
                    onClick={() => {
                      setPaymentHistoryActionMenuId('')
                      setPaymentHistoryActionMenuPosition({ top: 0, left: 0 })
                      setSelectedPaymentHistory(record)
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <strong>{record.studentId}</strong>
                    </td>
                    <td>
                      <strong className="branch-course-name">
                        {record.studentName}
                      </strong>
                    </td>
                    <td>
                      {record.courseBreakdown?.length > 1
                        ? record.courseBreakdown.map((item) => <div key={`${record.id}-${item.course}`}>{item.course}</div>)
                        : record.course}
                    </td>
                    <td>
                      {record.courseBreakdown?.length > 1
                        ? record.courseBreakdown.map((item) => <strong key={`${record.id}-${item.course}-amount`} style={{ display: 'block' }}>{formatBranchRupees(item.amount)}</strong>)
                        : <strong>{formatBranchRupees(record.amount)}</strong>}
                    </td>
                    <td>{formatBranchPaymentMode(record)}</td>
                    <td>{record.date}</td>

                    <td onClick={(event) => event.stopPropagation()}>
                      <div
                        className={`payment-history-actions-cell ${paymentHistoryActionMenuId === record.id ? 'menu-open' : ''}`.trim()}
                      >
                        <button
                          type="button"
                          className="payment-history-more-btn"
                          onMouseEnter={(event) => {
                            if (paymentHistoryActionCloseTimerRef.current) {
                              clearTimeout(paymentHistoryActionCloseTimerRef.current)
                            }
                            if (paymentHistoryActionMenuId !== record.id) {
                              openPaymentHistoryActionMenu(record, event.currentTarget)
                            }
                          }}
                          onMouseLeave={() => {
                            paymentHistoryActionCloseTimerRef.current = setTimeout(() => {
                              setPaymentHistoryActionMenuId('')
                              setPaymentHistoryActionMenuPosition({ top: 0, left: 0 })
                            }, 180)
                          }}
                          onClick={(event) =>
                            {
                              if (paymentHistoryActionMenuId === record.id) {
                                if (paymentHistoryActionCloseTimerRef.current) {
                                  clearTimeout(paymentHistoryActionCloseTimerRef.current)
                                }
                                setPaymentHistoryActionMenuId('')
                                setPaymentHistoryActionMenuPosition({ top: 0, left: 0 })
                                return
                              }

                              openPaymentHistoryActionMenu(record, event.currentTarget)
                            }
                          }
                          aria-label="Open payment actions"
                          aria-haspopup="menu"
                          aria-expanded={paymentHistoryActionMenuId === record.id}
                        >
                          <span className="payment-history-more-dots" aria-hidden="true">
                            <span />
                            <span />
                            <span />
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="7"
                    className="branch-course-empty-state"
                  >
                    No payment history found.
                  </td>
                </tr>
              )}
            </tbody>

          </table>

        </div>

        {totalPaymentHistoryPages > 1 && (
          <div
            className="branch-course-pagination"
            style={{ marginTop: '18px' }}
          >
            <button
              type="button"
              className="button button-ghost branch-course-pagination-button"
              onClick={() =>
                setPaymentHistoryPage((page) =>
                  Math.max(1, page - 1)
                )
              }
              disabled={safePaymentHistoryPage === 1}
            >
              Previous
            </button>

            <div className="branch-course-pagination-pages">
              {getPageNumberWindow(totalPaymentHistoryPages, safePaymentHistoryPage, 2).map((page) => (
                <button
                  key={page}
                  type="button"
                  className={`branch-course-pagination-page ${
                    page === safePaymentHistoryPage ? 'active' : ''
                  }`}
                  onClick={() => setPaymentHistoryPage(page)}
                >
                  {page}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="button button-ghost branch-course-pagination-button"
              onClick={() =>
                setPaymentHistoryPage((page) =>
                  Math.min(totalPaymentHistoryPages, page + 1)
                )
              }
              disabled={
                safePaymentHistoryPage === totalPaymentHistoryPages
              }
            >
              Next
            </button>
          </div>
        )}


        {/* =====================================================
            PAYMENT DETAILS POPUP
        ===================================================== */}

        {false ? (

          <div className="payment-popup-overlay">

            <div
              className="payment-confirmation-popup"
              style={{
                maxWidth: '520px',
              }}
            >

              <button
                type="button"
                className="receipt-popup-close"
                onClick={() =>
                  setSelectedPaymentHistory(null)
                }
              >
                ×
              </button>

              <h3>
                Payment Details
              </h3>

              <div className="confirmation-details">

                <div className="confirmation-detail-row">
                  <span>Student ID</span>
                  <strong>
                    {selectedPaymentHistory.studentId}
                  </strong>
                </div>

                <div className="confirmation-detail-row">
                  <span>Student</span>
                  <strong>
                    {selectedPaymentHistory.studentName}
                  </strong>
                </div>

                <div className="confirmation-detail-row">
                  <span>Course</span>
                  <strong>
                    {selectedPaymentHistory.course}
                  </strong>
                </div>

                <div className="confirmation-detail-row">
                  <span>Amount</span>
                  <strong className="confirmation-amount">
                    {formatBranchRupees(
                      selectedPaymentHistory.amount
                    )}
                  </strong>
                </div>

                <div className="confirmation-detail-row">
                  <span>Payment Mode</span>
                  <strong>
                    {formatBranchPaymentMode(selectedPaymentHistory)}
                  </strong>
                </div>

                <div className="confirmation-detail-row">
                  <span>Payment Date</span>
                  <strong>
                    {selectedPaymentHistory.date}
                  </strong>
                </div>

              </div>

              <div
                className="payment-popup-actions"
                style={{
                  marginTop: '20px',
                }}
              >
                <button
                  type="button"
                  className="popup-cancel-btn"
                  onClick={() =>
                    setSelectedPaymentHistory(null)
                  }
                >
                  Close
                </button>
              </div>

            </div>

          </div>

        ) : null}

        {selectedPaymentHistory && typeof document !== 'undefined' ? createPortal((
          <div
            className="payment-popup-overlay branch-payment-history-overlay"
            role="presentation"
          >
            <div
              className="payment-confirmation-popup branch-payment-history-popup"
              role="dialog"
              aria-modal="true"
              aria-labelledby="branch-payment-history-title"
              style={{
                maxWidth: '1120px',
                width: 'min(1120px, 96vw)',
                maxHeight: '92vh',
                overflowY: 'auto',
              }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="receipt-popup-close"
                onClick={() => setSelectedPaymentHistory(null)}
                aria-label="Close payment details"
              >
                ×
              </button>

              <div className="branch-payment-history-header">
                <div className="branch-payment-history-profile">
                  <div className="branch-payment-history-avatar" aria-hidden="true">
                    {(selectedPaymentHistoryDetails?.student?.studentName || selectedPaymentHistory?.studentName || '?')
                      .trim()
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                  <div className="branch-payment-history-title-copy">
                    <p className="branch-payment-history-kicker">Payment History</p>
                    <h3 id="branch-payment-history-title">
                      {selectedPaymentHistoryDetails?.student?.studentName || selectedPaymentHistory.studentName}
                    </h3>
                    <p className="branch-payment-history-subtitle">
                      {selectedPaymentHistoryDetails?.student?.studentId || selectedPaymentHistory.studentId || '-'}
                      {' · '}
                      {selectedPaymentHistoryDetails?.student?.courseName || selectedPaymentHistory.course || selectedPaymentHistory.courseName || '-'}
                    </p>
                  </div>
                </div>

                <div className="branch-payment-history-header-actions">
                  <span className={`branch-payment-status-badge is-${selectedPaymentHistoryDetails?.paymentSummary?.paymentStatus === 'Completed' ? 'paid' : selectedPaymentHistoryDetails?.paymentSummary?.paymentStatus === 'Overdue' ? 'overdue' : selectedPaymentHistoryDetails?.paymentSummary?.paymentStatus === 'Partially Paid' ? 'partial' : 'pending'}`}>
                    {selectedPaymentHistoryDetails?.paymentSummary?.paymentStatus || getBranchPaymentStatusLabel(selectedPaymentHistory)}
                  </span>
                  <button
                    type="button"
                    className="branch-payment-history-download-btn"
                    onClick={() => handleDownloadSelectedPaymentReceipt(selectedPaymentHistoryDetails?.paymentHistoryRows?.[0] || selectedPaymentHistory)}
                  >
                    <Download size={16} strokeWidth={2.2} aria-hidden="true" focusable="false" />
                    <span>Download Receipt</span>
                  </button>
                </div>
              </div>

              <div className="branch-payment-history-summary-grid">
                {selectedPaymentHistoryDetails?.coursePaymentRows?.length > 1
                  ? selectedPaymentHistoryDetails.coursePaymentRows.map(({ student: courseStudent, summary }) => (
                    <Fragment key={`payment-course-summary-${courseStudent.courseId || courseStudent.courseName}`}>
                      <article className="branch-payment-history-hero-card">
                        <span>{courseStudent.courseName}</span>
                        <strong>{formatBranchRupees(summary.totalFee || 0)}</strong>
                        <small>Total fee</small>
                      </article>
                      <article className="branch-payment-history-hero-card is-success">
                        <span>{courseStudent.courseName} · Paid</span>
                        <strong>{formatBranchRupees(summary.paidAmount || 0)}</strong>
                        <small>Collected so far</small>
                      </article>
                      <article className="branch-payment-history-hero-card is-warning">
                        <span>{courseStudent.courseName} · Balance</span>
                        <strong>{formatBranchRupees(summary.pendingAmount || 0)}</strong>
                        <small>Remaining amount</small>
                      </article>
                      <article className="branch-payment-history-hero-card is-success">
                        <span>{courseStudent.courseName} · Progress</span>
                        <strong>{formatBranchPercentage(summary.totalFee ? (summary.paidAmount / summary.totalFee) * 100 : 0)}%</strong>
                        <small>Collected against course fee</small>
                      </article>
                    </Fragment>
                  ))
                  : (
                    <>
                      <article className="branch-payment-history-hero-card"><span>Payment amount</span><strong>{formatBranchRupees(selectedPaymentHistoryDetails?.paymentSummary?.totalFee || 0)}</strong><small>Total fee</small></article>
                      <article className="branch-payment-history-hero-card is-success"><span>Paid Amount</span><strong>{formatBranchRupees(selectedPaymentHistoryDetails?.paymentSummary?.paidAmount || 0)}</strong><small>Collected so far</small></article>
                      <article className="branch-payment-history-hero-card is-warning"><span>Balance</span><strong>{formatBranchRupees(selectedPaymentHistoryDetails?.paymentSummary?.pendingAmount || 0)}</strong><small>Remaining amount</small></article>
                      <article className="branch-payment-history-hero-card is-success"><span>Payment Progress (%)</span><strong>{formatBranchPercentage(selectedPaymentHistoryDetails?.paymentSummary?.totalFee ? (selectedPaymentHistoryDetails.paymentSummary.paidAmount / selectedPaymentHistoryDetails.paymentSummary.totalFee) * 100 : 0)}%</strong><small>Collected against total fee</small></article>
                    </>
                  )}
              </div>

              <section className="branch-payment-history-section">
                <div className="branch-payment-history-section-heading">
                  <span>Installment Details</span>
                  <p>Each installment shows the due date, payment mode, and status.</p>
                </div>
                <div className="branch-payment-history-table-shell">
                  <table className="branch-payment-history-table">
                    <thead>
                      <tr>
                        <th>Installment</th>
                        <th>Amount</th>
                        <th>Due Date</th>
                        <th>Payment Mode</th>
                        <th>Paid Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedPaymentHistoryDetails?.coursePaymentRows?.length > 1
                        ? selectedPaymentHistoryDetails.coursePaymentRows.flatMap(({ student: courseStudent }) => {
                          const courseName = courseStudent.courseName || 'Course'
                          return [
                            <tr key={`${courseName}-heading`}><td colSpan="6"><strong>{courseName}</strong></td></tr>,
                            ...(Array.isArray(courseStudent.installmentSchedule) ? courseStudent.installmentSchedule : []).map((installment, index) => {
                              const amount = Number(installment.amount ?? installment.installmentAmount ?? 0)
                              const paidAmount = Number(installment.paidAmount ?? installment.amountPaid ?? 0)
                              const installmentNumber = Number(installment.installmentNumber || installment.number || index + 1)
                              const paidRecord = selectedPaymentHistoryDetails.paymentHistoryRows.find((record) => (
                                String(record.course || record.courseName || '').trim().toLowerCase() === courseName.trim().toLowerCase() &&
                                Number(record.installmentNumber || 0) === installmentNumber
                              ))
                              const isPaid = amount > 0 && paidAmount >= amount
                              const dueDate = installment.dueDate || installment.date || ''
                              const isOverdue = !isPaid && dueDate && new Date(dueDate) < new Date()
                              return <tr key={`${courseName}-${index}-${amount}`}>
                                <td><strong>Installment {index + 1}/{courseStudent.installmentSchedule.length}</strong></td>
                                <td>{formatBranchRupees(amount)}</td>
                                <td>{formatBranchPaymentDate(dueDate)}</td>
                                <td>{paidAmount > 0 ? formatBranchPaymentMode(paidRecord || installment) : '-'}</td>
                                <td>{paidAmount > 0 ? (paidRecord?.paymentDateLabel || formatBranchPaymentDate(installment.paymentDate || installment.paidDate || installment.paidAt)) : '-'}</td>
                                <td><span className={`branch-payment-status-badge is-${isPaid ? 'paid' : isOverdue ? 'overdue' : paidAmount > 0 ? 'partial' : 'pending'}`}>{isPaid ? 'Paid' : isOverdue ? 'Due' : paidAmount > 0 ? 'Partially Paid' : 'Pending'}</span></td>
                              </tr>
                            }),
                          ]
                        })
                        : selectedPaymentHistoryDetails?.installmentRows?.length ? selectedPaymentHistoryDetails.installmentRows.map((installment) => (
                          <tr key={`${installment.installmentNumber}-${installment.dueDate || installment.paidDate || installment.amount}`}>
                            <td><strong>{installment.installmentLabel}</strong></td>
                            <td>{formatBranchRupees(installment.amount || 0)}</td>
                            <td>{formatBranchPaymentDate(installment.dueDate)}</td>
                            <td>{installment.paymentMode || '-'}</td>
                            <td>{installment.paidDate || '-'}</td>
                            <td><span className={`branch-payment-status-badge is-${installment.statusTone}`}>{installment.status || '-'}</span></td>
                          </tr>
                        )) : (
                        <tr>
                          <td colSpan="6" className="branch-payment-history-empty-state">No installment details found.</td>
                        </tr>
                        )}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="branch-payment-history-section">
                <div className="branch-payment-history-section-heading">
                  <span>Payment History</span>
                  <p>Download any receipt directly from the history rows.</p>
                </div>
                <div className="branch-payment-history-table-shell">
                  <table className="branch-payment-history-table">
                    <thead>
                      <tr>
                        <th>Payment Date</th>
                        <th>Course</th>
                        <th>Amount</th>
                        <th>Payment Mode</th>
                        <th>Installment Number</th>
                        <th>Receipt Download</th>
                        <th>Payment Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedPaymentHistoryDetails?.paymentHistoryRows?.length ? selectedPaymentHistoryDetails.paymentHistoryRows.map((record) => (
                        <tr key={record.id}>
                          <td>{record.paymentDateLabel || '-'}</td>
                          <td>{record.course || record.courseName || '-'}</td>
                          <td><strong>{formatBranchRupees(record.amount || 0)}</strong></td>
                          <td>{record.paymentModeLabel || '-'}</td>
                          <td>{record.installmentLabel || '-'}</td>
                          <td>
                            <button
                              type="button"
                              className="branch-payment-history-download-link"
                              onClick={() => handleDownloadSelectedPaymentReceipt(record)}
                            >
                              Download
                            </button>
                          </td>
                          <td>
                            <span className={`branch-payment-status-badge is-${record.paymentStatusTone}`}>
                              {record.paymentStatusLabel || '-'}
                            </span>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan="7" className="branch-payment-history-empty-state">No payment history found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="branch-payment-history-next-payment">
                <div className="branch-payment-history-next-payment-copy">
                  <span>Next Payment</span>
                  <strong>{formatBranchRupees(selectedPaymentHistoryDetails?.paymentSummary?.nextInstallmentAmount || 0)}</strong>
                </div>
                <div className="branch-payment-history-next-payment-copy">
                  <span>Due Date</span>
                  <strong>{formatBranchPaymentDate(selectedPaymentHistoryDetails?.paymentSummary?.nextDueDate)}</strong>
                </div>
                <div className="branch-payment-history-next-payment-copy">
                  <span>Status</span>
                  <strong>{selectedPaymentHistoryDetails?.paymentSummary?.paymentStatus || getBranchPaymentStatusLabel(selectedPaymentHistory)}</strong>
                </div>
              </section>

              <div className="payment-popup-actions branch-payment-history-actions">
                <button
                  type="button"
                  className="popup-cancel-btn"
                  onClick={() => setSelectedPaymentHistory(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        ), document.body) : null}

        {ledgerStudent ? (typeof document !== 'undefined' ? createPortal((
          <div className="payment-popup-overlay">
            <div
              className="payment-confirmation-popup branch-ledger-popup"
              style={{
                maxWidth: '980px',
                width: 'min(980px, 96vw)',
              }}
            >
              <button
                type="button"
                className="receipt-popup-close"
                onClick={closeBranchLedger}
              >
                ×
              </button>

              <div className="branch-ledger-popup-header">
                <div>
                  <h3>Student Ledger</h3>
                  <p className="branch-ledger-popup-subtitle">
                    {ledgerStudent.studentName || '-'} · {ledgerStudent.studentId || '-'} · {
                      ledgerStudent.courseName ||
                      ledgerStudent.courseInterested ||
                      ledgerStudent.course?.name ||
                      '-'
                    }
                  </p>
                </div>

              </div>

              <div className="branch-ledger-summary-grid" aria-busy={ledgerLoading}>
                <article className="branch-ledger-summary-card">
                  <span>Total Debit</span>
                  {ledgerLoading ? <span className="branch-ledger-value-skeleton" aria-label="Loading total debit" /> : <strong>{formatBranchRupees(ledgerView.summary?.totalDebit ?? 0)}</strong>}
                </article>
                <article className="branch-ledger-summary-card">
                  <span>Total Credit</span>
                  {ledgerLoading ? <span className="branch-ledger-value-skeleton" aria-label="Loading total credit" /> : <strong>{formatBranchRupees(ledgerView.summary?.totalCredit ?? 0)}</strong>}
                </article>
                <article className="branch-ledger-summary-card branch-ledger-summary-card-emphasis">
                  <span>Outstanding Balance</span>
                  {ledgerLoading ? <span className="branch-ledger-value-skeleton" aria-label="Loading outstanding balance" /> : <strong>{formatBranchRupees(ledgerView.summary?.outstandingBalance ?? 0)}</strong>}
                </article>
                <article className="branch-ledger-summary-card">
                  <span>Entries</span>
                  {ledgerLoading ? <span className="branch-ledger-value-skeleton" aria-label="Loading entry count" /> : <strong>{ledgerView.summary?.entryCount ?? ledgerView.entries.length ?? 0}</strong>}
                </article>
              </div>

              {ledgerError ? (
                <div className="branch-ledger-note">
                  {ledgerError}
                </div>
              ) : null}

              <div className="branch-ledger-table-shell">
                {ledgerLoading ? (
                  <div className="branch-ledger-loading" role="status" aria-live="polite">
                    <span className="branch-ledger-spinner" aria-hidden="true" />
                    <div>
                      <strong>Loading student ledger</strong>
                      <span>Fetching the latest fee and payment entries...</span>
                    </div>
                  </div>
                ) : null}
                <table className="branch-ledger-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Description</th>
                      <th>Debit</th>
                      <th>Credit</th>
                      <th>Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgerLoading ? (
                      Array.from({ length: 4 }, (_, index) => (
                        <tr key={`ledger-loading-${index}`} className="branch-ledger-skeleton-row">
                          {Array.from({ length: 5 }, (_, cellIndex) => <td key={`ledger-loading-${index}-${cellIndex}`}><span /></td>)}
                        </tr>
                      ))
                    ) : ledgerView.entries.length ? (
                      ledgerView.entries.map((entry) => (
                        <tr key={entry.id}>
                          <td>{formatBranchPaymentDate(entry.dateRaw || entry.paymentDateRaw || entry.createdAt || entry.date)}</td>
                          <td>
                            <strong className="branch-course-name">
                              {entry.description || entry.payAgainst || entry.referenceType || '-'}
                            </strong>
                            {entry.paymentMode ? (
                              <div className="branch-ledger-note">
                                {entry.paymentMode}
                              </div>
                            ) : null}
                          </td>
                          <td>
                            <strong>
                              {Number(entry.debit || 0) > 0 ? formatBranchRupees(entry.debit) : '-'}
                            </strong>
                          </td>
                          <td>
                            <strong>
                              {Number(entry.credit || 0) > 0 ? formatBranchRupees(entry.credit) : '-'}
                            </strong>
                          </td>
                          <td>
                            <strong>
                              {formatBranchRupees(entry.runningBalance ?? entry.studentBalanceAfter ?? 0)}
                            </strong>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="branch-course-empty-state">
                          No ledger entries found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="payment-popup-actions" style={{ marginTop: '12px' }}>
                <button
                  type="button"
                  className="popup-cancel-btn"
                  onClick={closeBranchLedger}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        ), document.body) : null) : null}

        {false && (
          <div className="payment-popup-overlay">
            <div
              className="payment-confirmation-popup"
              style={{
                maxWidth: '520px',
              }}
            >
              <button
                type="button"
                className="receipt-popup-close"
                onClick={() => setPendingRecordPaymentStudent(null)}
              >
                Ã—
              </button>

              <h3>Record Payment?</h3>

              <div className="confirmation-details">
                <div className="confirmation-detail-row">
                  <span>Student ID</span>
                  <strong>{pendingRecordPaymentStudent.studentId || '-'}</strong>
                </div>

                <div className="confirmation-detail-row">
                  <span>Student</span>
                  <strong>{pendingRecordPaymentStudent.studentName || '-'}</strong>
                </div>

                <div className="confirmation-detail-row">
                  <span>Course</span>
                  <strong>{pendingRecordPaymentStudent.courseName || pendingRecordPaymentStudent.courseInterested || pendingRecordPaymentStudent.course?.name || '-'}</strong>
                </div>

                <div className="confirmation-detail-row">
                  <span>Action</span>
                  <strong>Open Payments tab</strong>
                </div>
              </div>

              <div
                className="payment-popup-actions"
                style={{
                  marginTop: '20px',
                }}
              >
                <button
                  type="button"
                  className="popup-cancel-btn"
                  onClick={() => setPendingRecordPaymentStudent(null)}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="button button-solid"
                  onClick={confirmRecordPayment}
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        )}

      </div>

    </BranchDashboardSection>

  ) : (

    // =====================================================
    // MAIN PAYMENTS PAGE
    // =====================================================

    <BranchDashboardSection
      title="Payments"
      description="Track collections and pending dues across all students."
      actions={(
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >

          {/* TOTAL STUDENTS */}
          <div className="branch-dashboard-section-summary">
            <span>Total students:</span>
            <strong>
              {filteredBranchPaymentRows.length}
            </strong>
          </div>


          {/* RECORD PAYMENT */}
          <button
            type="button"
            className="button button-solid"
            onClick={() => {
              setShowPaymentHistory(false);
              setRecordPaymentStudent({});
            }}
          >
            Record Payment
          </button>


          {/* VIEW HISTORY */}
          <button
            type="button"
            className="button button-ghost"
            onClick={() => {
              setRecordPaymentStudent(null);
              setPaymentHistoryPage(1);
              setShowPaymentHistory(true);
            }}
          >
            View History
          </button>

        </div>
      )}
    >

      {/* =====================================================
          4 SUMMARY CARDS
      ===================================================== */}

      <div
        className="branch-dashboard-stats"
        data-layout="payments-summary"
        style={{
          marginBottom: '20px',
        }}
      >

        {/* PENDING PAYMENTS */}
        <article className="branch-dashboard-stat-card payment-summary-card payment-summary-card--pending">

          <span className="payment-summary-card-icon" aria-hidden="true">
            <IndianRupee size={22} strokeWidth={2.2} />
          </span>

          <div className="payment-summary-card-content">
          <span className={isPaymentSummaryLoading ? 'payment-summary-skeleton payment-summary-skeleton-label' : ''}>
            {isPaymentSummaryLoading ? '' : 'Pending Payments'}
          </span>

          <strong className={isPaymentSummaryLoading ? 'payment-summary-skeleton payment-summary-skeleton-value' : ''}>
            {isPaymentSummaryLoading ? '' : formatBranchCourseAmount(branchPaymentStats.totalPending ?? 0)}
          </strong>

          <small className={isPaymentSummaryLoading ? 'payment-summary-skeleton payment-summary-skeleton-note' : ''}>
            {isPaymentSummaryLoading ? '' : 'Total pending amount'}
          </small>
          </div>

        </article>

        {/* TODAY'S PAYMENTS */}
        <article className="branch-dashboard-stat-card payment-summary-card payment-summary-card--today">

          <span className="payment-summary-card-icon" aria-hidden="true">
            <Wallet size={22} strokeWidth={2.2} />
          </span>

          <div className="payment-summary-card-content">
          <span className={isPaymentSummaryLoading ? 'payment-summary-skeleton payment-summary-skeleton-label' : ''}>
            {isPaymentSummaryLoading ? '' : "Today's Payments"}
          </span>

          <strong className={isPaymentSummaryLoading ? 'payment-summary-skeleton payment-summary-skeleton-value' : ''}>
            {isPaymentSummaryLoading ? '' : formatBranchCourseAmount(todaysPaymentAmount ?? 0)}
          </strong>

          <small className={isPaymentSummaryLoading ? 'payment-summary-skeleton payment-summary-skeleton-note' : ''}>
            {isPaymentSummaryLoading ? '' : 'Amount collected today'}
          </small>
          </div>

        </article>

        {/* FULLY PAID */}
        <article className="branch-dashboard-stat-card payment-summary-card payment-summary-card--paid">

          <span className="payment-summary-card-icon" aria-hidden="true">
            <CheckCircle2 size={22} strokeWidth={2.2} />
          </span>

          <div className="payment-summary-card-content">
          <span className={isPaymentSummaryLoading ? 'payment-summary-skeleton payment-summary-skeleton-label' : ''}>
            {isPaymentSummaryLoading ? '' : 'Fully Paid'}
          </span>

          <strong className={isPaymentSummaryLoading ? 'payment-summary-skeleton payment-summary-skeleton-value' : ''}>
            {isPaymentSummaryLoading ? '' : branchPaymentStats.paidCount}
          </strong>

          <small className={isPaymentSummaryLoading ? 'payment-summary-skeleton payment-summary-skeleton-note' : ''}>
            {isPaymentSummaryLoading ? '' : 'Students cleared in full'}
          </small>
          </div>

        </article>

      </div>


      {/* =====================================================
          STUDENT PAYMENT SUMMARY FILTER
      ===================================================== */}

      <div
        className="faculty-search-filter-bar"
        style={{
          marginBottom: '16px',
          display: 'flex',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >

        <div
          className="faculty-search-wrapper"
          style={{
            display: 'flex',
            gap: '8px',
            width: '370px',
          }}
        >

          <input
            type="text"
            placeholder="Search by student, ID or course"
            value={paymentSearchTerm}
            onChange={(e) => {
              setPaymentSearchTerm(e.target.value);
              setPaymentPage(1);
            }}
            className="faculty-search-input"
            style={{
              flex: 1,
              minWidth: 0,
            }}
          />

        </div>


        <BranchCourseFilterSelect
          value={paymentStatusFilter}
          width={170}
          ariaLabel="Filter payment summary by status"
          options={[
            { value: 'all', label: 'All Statuses' },
            { value: 'completed', label: 'Completed' },
            { value: 'partially-paid', label: 'Partially Paid' },
            { value: 'pending', label: 'Pending' },
            { value: 'discontinued', label: 'Discontinued' },
          ]}
          onChange={(value) => {
            setPaymentStatusFilter(value)
            setPaymentPage(1)
          }}
        />

      </div>


      {/* =====================================================
          STUDENT PAYMENT SUMMARY TABLE
      ===================================================== */}

      <div className="branch-course-table-shell branch-payment-table-shell">

        <table className="branch-course-table">

          <thead>

            <tr>
              <th>Student ID</th>
              <th>Student Name</th>
              <th>Course</th>
              <th>Total Fee</th>
              <th>Paid</th>
              <th>Pending</th>
              <th>Next Installment</th>
              <th>Due Date</th>
              <th>Status</th>
            </tr>

          </thead>


          <tbody>

            {isBranchStudentsLoading || loadedBranchStudentScopeKey !== branchStudentScopeKey || (!branchStudentScope.id && !branchStudentScope.branchCode) ? (

              Array.from({ length: BRANCH_PAYMENTS_PER_PAGE }, (_, rowIndex) => (
                <tr key={`payment-loading-${rowIndex}`} className="branch-student-loading-row" aria-hidden="true">
                  {Array.from({ length: 9 }, (_, cellIndex) => (
                    <td key={`payment-loading-${rowIndex}-${cellIndex}`}><span /></td>
                  ))}
                </tr>
              ))

            ) : visibleBranchPaymentRows.length ? (

              visibleBranchPaymentRows.map(
                ({ student, summary }) => (

                  <tr key={`${student.studentId || student.id}-${student.courseId || student.courseName || 'course'}`}>

                    <td>
                      <strong>
                        {student.studentId || '-'}
                      </strong>
                    </td>


                    <td>
                      <strong className="branch-course-name">
                        {student.studentName || '-'}
                      </strong>
                    </td>


                    <td>
                      <span className="branch-student-course">
                        {
                          student.courseName ||
                          student.courseInterested ||
                          student.course?.name ||
                          '-'
                        }
                      </span>
                    </td>


                    <td>
                      <strong>
                        {formatBranchRupees(
                          summary.totalFee
                        )}
                      </strong>
                    </td>


                    <td>
                      <span className="branch-student-paid">
                        {formatBranchRupees(
                          summary.paidAmount
                        )}
                      </span>
                    </td>


                    <td>
                      {formatBranchRupees(
                        summary.pendingAmount
                      )}
                    </td>


                    <td>

                      {summary.nextInstallment ? (

                        <div className="branch-next-installment">

                          <strong>
                            {formatBranchRupees(
                              summary.nextInstallmentAmount
                            )}
                          </strong>

                          <span>
                            Installment {
                              summary.nextInstallment
                                .installmentNumber ||
                              summary.nextInstallment.number ||
                              ''
                            }
                          </span>

                        </div>

                      ) : (

                        <span className="branch-no-installment">
                          -
                        </span>

                      )}

                    </td>


                    <td>

                      <span className="branch-student-due-date">
                        {formatBranchPaymentDate(
                          summary.nextDueDate
                        )}
                      </span>

                    </td>


                    <td>

                      <span
                        className={`branch-student-payment-status ${
                          summary.paymentStatus
                            .toLowerCase()
                            .replace(/\s+/g, '-')
                        }`}
                      >
                        {summary.paymentStatus}
                      </span>

                    </td>

                  </tr>

                )

              )

            ) : (

              <tr>

                <td
                  colSpan="9"
                  className="branch-course-empty-state"
                >
                  No payment records found.
                </td>

              </tr>

            )}

          </tbody>

        </table>

      </div>


      {/* =====================================================
          PAGINATION
      ===================================================== */}

      {filteredBranchPaymentRows.length >
        BRANCH_PAYMENTS_PER_PAGE ? (

        <div className="branch-course-pagination">

          <button
            type="button"
            className="branch-course-pagination-button"
            onClick={() =>
              setPaymentPage((c) =>
                Math.max(1, c - 1)
              )
            }
            disabled={
              safePaymentPage === 1
            }
          >
            Prev
          </button>


          <div
            className="branch-course-pagination-pages"
            role="navigation"
            aria-label="Payment pagination"
          >

            {getPageNumberWindow(totalPaymentPages, safePaymentPage, 2).map((pg) => (

              <button
                key={pg}
                type="button"
                className={`branch-course-pagination-page ${
                  pg === safePaymentPage
                    ? 'is-active'
                    : ''
                }`.trim()}
                onClick={() =>
                  setPaymentPage(pg)
                }
                aria-current={
                  pg === safePaymentPage
                    ? 'page'
                    : undefined
                }
              >
                {pg}
              </button>

            ))}

          </div>


          <button
            type="button"
            className="branch-course-pagination-button"
            onClick={() =>
              setPaymentPage((c) =>
                Math.min(
                  totalPaymentPages,
                  c + 1
                )
              )
            }
            disabled={
              safePaymentPage === totalPaymentPages
            }
          >
            Next
          </button>

        </div>

      ) : null}

    </BranchDashboardSection>

  )

) : null}
              
              {activeSection === 'helpdesk' || activeSection.startsWith('helpdesk-') ? (
                <HelpdeskSupportPanel
                  roleLabel="your branch workspace"
                  activeView={activeSection}
                />
              ) : null}

              {activeSection === 'settings' ? (
                <AccountSettingsPanel
                  displayName={branchAdminDisplay}
                  email={branchEmail}
                  roleLabel="Branch Admin"
                  onForgotPassword={openForgotPassword}
                />
              ) : null}

              {activeSection === 'profile' ? (
                <BranchDashboardSection title="Profile" description="Manage your branch profile and account information.">
                  {!branchProfile && !branchData ? <BranchProfileSkeleton /> : <>
                  <article className="branch-profile-identity-card">
                    <div className="branch-profile-identity">
                      <div className="branch-profile-avatar" aria-hidden="true">{String(branchAdminDisplay || 'A').trim().charAt(0).toUpperCase()}</div>
                      <div>
                        <strong>{branchAdminDisplay}</strong>
                        <span>Branch Administrator</span>
                        <small className="branch-profile-meta-clean">{branchTitle} - {branchLocation}</small>
                        <small>{branchTitle} • {branchLocation}</small>
                      </div>
                    </div>
                    <button type="button" className="branch-profile-calendar-button" onClick={() => navigate('/branch-dashboard?section=calendar&from=profile')}>
                      <CalendarDays size={17} strokeWidth={2.2} />
                      <span>Calendar</span>
                    </button>
                  </article>

                  <section className="branch-profile-details-section" aria-labelledby="branch-information-heading">
                    <h3 id="branch-information-heading">Branch Information</h3>
                    <div className="branch-profile-information-card">
                      <p>Basic information about this branch.</p>
                      <div className="branch-profile-information-grid">
                        <div className="branch-profile-information-field">
                          <span>Branch ID</span>
                          <strong>{branchProfile?.branchId || branchProfile?.branchCode || branchData?.branchId || branchData?.branchCode || '-'}</strong>
                        </div>
                        <div className="branch-profile-information-field">
                          <span>Branch Admin</span>
                          <strong>{branchAdminDisplay}</strong>
                        </div>
                        <div className="branch-profile-information-field">
                          <span>Branch Name</span>
                          <strong>{branchTitle}</strong>
                        </div>
                        <div className="branch-profile-information-field">
                          <span>Location</span>
                          <strong>{branchLocation}</strong>
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="branch-profile-security-section" aria-labelledby="account-security-heading">
                    <h3 id="account-security-heading">Account &amp; Security</h3>
                    <div className="branch-profile-security-card">
                      <div className="branch-profile-security-row">
                        <div>
                          <strong>Email</strong>
                          <span>{branchEmail}</span>
                        </div>
                        <button type="button" onClick={openForgotPassword}>Change Password <ChevronRight size={17} /></button>
                      </div>
                      <div className="branch-profile-security-row">
                        <div>
                          <strong>Password</strong>
                          <span className="branch-profile-password-mask">&#8226;&#8226;&#8226;&#8226;&#8226;&#8226;&#8226;&#8226;</span>
                          <span>••••••••</span>
                        </div>
                        <button type="button" onClick={openForgotPassword}>Change Password <ChevronRight size={17} /></button>
                      </div>
                    </div>
                  </section>
                  </>}
                </BranchDashboardSection>
              ) : null}

              {activeSection === 'faculty' ? (
                <BranchFacultyPage
                  branchCode={branchProfile?.branchId || branchProfile?.branchCode || branchData?.branchId || branchData?.branchCode || ''}
                  branchId={branchProfile?.id || branchProfile?.branchId || branchData?.id || branchData?.branchId || ''}
                  branchBatchGroups={branchBatchGroups}
                  branchStudents={branchStudents}
                  realtimeRefreshToken={branchRealtimeRefreshToken}
                />
              ) : null}
              {activeSection === 'sales-crm' ? (
                <BranchSalesCrmPage key={activeSection} view="admins" />
              ) : null}
              {activeSection === 'sales-admin-directory' ? (
                <BranchSalesCrmPage key={activeSection} view="admins" title="Sales Admin" showReportAction={false} showLeadImportAction={!isSuperAdminEmbeddedView} showLeadDistributionAction />
              ) : null}
              {activeSection === 'sales-admin' ? (
                <BranchSalesCrmPage key={activeSection} view="admins" title="Sales Admin" showReportAction={false} showLeadImportAction={false} showActionColumn={false} />
              ) : null}
            </div>
          </main>
        </div>

        {pendingRecordPaymentStudent ? (
          <div className="payment-popup-overlay">
            <div
              className="payment-confirmation-popup"
              style={{
                maxWidth: '520px',
              }}
            >
              <button
                type="button"
                className="receipt-popup-close"
                onClick={() => setPendingRecordPaymentStudent(null)}
                aria-label="Close record payment confirmation"
              >
                x
              </button>

              <h3>Confirm Payment</h3>

              <p className="payment-confirmation-copy">
                Are you sure you want to confirm this payment for this student?
              </p>

              {/* <div className="confirmation-details">
                <div className="confirmation-detail-row">
                  <span>Student ID</span>
                  <strong>{pendingRecordPaymentStudent.studentId || '-'}</strong>
                </div>

                <div className="confirmation-detail-row">
                  <span>Student</span>
                  <strong>{pendingRecordPaymentStudent.studentName || '-'}</strong>
                </div>

                <div className="confirmation-detail-row">
                  <span>Amount</span>
                  <strong>
                    {formatBranchRupees(
                      pendingRecordPaymentStudent.paymentSummary?.nextInstallmentAmount ||
                        pendingRecordPaymentStudent.paymentSummary?.pendingAmount ||
                        0,
                    )}
                  </strong>
                </div>

                <div className="confirmation-detail-row">
                  <span>Payment</span>
                  <strong>
                    {pendingRecordPaymentStudent.paymentSummary?.nextInstallmentLabel ||
                      'Installment'}
                  </strong>
                </div>
              </div> */}

              <div
                className="payment-popup-actions"
                style={{
                  marginTop: '20px',
                }}
              >
                <button
                  type="button"
                  className="popup-cancel-btn"
                  onClick={() => setPendingRecordPaymentStudent(null)}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="button button-solid"
                  onClick={confirmRecordPayment}
                >
                  Confirm Payment
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {typeof document !== 'undefined' && isPaymentPlanRequiredOpen
          ? createPortal(
            <div className="payment-popup-overlay" role="presentation">
              <div
                className="payment-confirmation-popup branch-payment-plan-required-popup"
                role="dialog"
                aria-modal="true"
                aria-labelledby="payment-plan-required-title"
                aria-describedby="payment-plan-required-description"
              >
                <button
                  type="button"
                  className="receipt-popup-close"
                  onClick={closePaymentPlanRequiredModal}
                  aria-label="Close payment plan required dialog"
                >
                  x
                </button>

                <h3 id="payment-plan-required-title">Payment Plan Required</h3>
                <p id="payment-plan-required-description" className="payment-confirmation-copy">
                  No installment payment plan has been created yet.
                  <br />
                  Please create an installment payment plan before adding a course.
                </p>

                <div className="payment-popup-actions" style={{ marginTop: '22px' }}>
                  <button
                    type="button"
                    className="popup-cancel-btn"
                    onClick={closePaymentPlanRequiredModal}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="button button-solid"
                    onClick={goToCreatePaymentPlan}
                  >
                    Create Payment Plan
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
          : null}

        {typeof document !== 'undefined' && isStudentSetupRequiredOpen
          ? createPortal(
            <div className="payment-popup-overlay" role="presentation">
              <div
                className="payment-confirmation-popup branch-student-setup-required-popup"
                role="dialog"
                aria-modal="true"
                aria-labelledby="student-setup-required-title"
                aria-describedby="student-setup-required-description"
                onClick={(event) => event.stopPropagation()}
              >
                <button
                  type="button"
                  className="receipt-popup-close"
                  onClick={closeStudentSetupRequiredPopup}
                  aria-label="Close setup required dialog"
                >
                  X
                </button>

                <div className="student-setup-required-icon" aria-hidden="true">
                  <BadgeInfo size={24} strokeWidth={2.2} />
                </div>

                <h3 id="student-setup-required-title">Create batches before adding students</h3>
                <p id="student-setup-required-description" className="student-setup-required-copy">
                  Please assign a faculty member and create at least one batch before adding students. Once the setup is complete, you can add students to the branch.
                </p>

                <div className="payment-popup-actions" style={{ marginTop: '16px' }}>
                  <button
                    type="button"
                    className="popup-cancel-btn"
                    onClick={closeStudentSetupRequiredPopup}
                  >
                    OK
                  </button>

                  <button
                    type="button"
                    className="button button-solid"
                    onClick={goToBatchesFromStudentSetupPopup}
                  >
                    Go Batches
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
          : null}

        {isCourseEditLoading ? (
          <div className="course-edit-loading-overlay" role="status" aria-live="polite" aria-busy="true">
            <div className="course-edit-loading-panel">
              <span className="course-edit-loading-icon" aria-hidden="true">
                <Loader2 size={28} className="course-save-spinner" />
              </span>
              <strong>Loading course details</strong>
              <span>Please wait while the edit form is prepared.</span>
            </div>
          </div>
        ) : null}

        {isAddCourseOpen ? (
          <div className="course-modal-backdrop" role="presentation">
            <form
              className="course-modal panel-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="branch-add-course-title"
              onClick={(event) => event.stopPropagation()}
              onSubmit={handleAddCourseSubmit}
            >
              <div className="course-modal-header">
                <div>
                  <p className="section-kicker">Course Entry</p>
                  <h3 id="branch-add-course-title">{editingCourseId ? 'Edit Course' : 'Add Course'}</h3>
                </div>
                <span className="detail-badge">Required fields marked *</span>
              </div>

              {courseCalculations.error ? <div className="course-validation-note" role="alert">{courseCalculations.error}</div> : null}
              {courseCalculations.pending ? <div className="course-validation-note" role="status">Updating course amounts and percentages...</div> : null}
              <div className="course-stepper" aria-label="Course creation steps">
                <button
                  type="button"
                  className={`course-stepper-item ${addCourseStep === 1 ? 'is-active' : ''}`.trim()}
                  onClick={() => setAddCourseStep(1)}
                >
                  <span className="course-stepper-icon" aria-hidden="true">
                    <FileText size={20} strokeWidth={2.3} />
                  </span>
                  <strong>Basic Details</strong>
                </button>
                <button
                  type="button"
                  className={`course-stepper-item ${addCourseStep === 2 ? 'is-active' : ''}`.trim()}
                  onClick={() => {
                    setAddCourseStep(2)
                    setCourseEditorStage('closed')
                    setIsSubmoduleDraftOpen(false)
                  }}
                  disabled={Object.keys(addCourseValidationErrors.basic).length > 0}
                >
                  <span className="course-stepper-icon" aria-hidden="true">
                    <Layers3 size={20} strokeWidth={2.3} />
                  </span>
                  <strong>Modules & Submodules</strong>
                </button>
                <button
                  type="button"
                  className={`course-stepper-item ${addCourseStep === 3 ? 'is-active' : ''}`.trim()}
                  onClick={() => {
                    setAddCourseStep(3)
                    setCourseEditorStage('closed')
                    setIsSubmoduleDraftOpen(false)
                    setSelectedSavedModelIndex(0)
                    setSelectedSavedSubmodelIndex(0)
                    setIsCourseSubmoduleListExpanded(false)
                  }}
                  disabled={Boolean(Object.keys(addCourseValidationErrors.basic).length > 0 || addCourseValidationErrors.hierarchy.modelsError)}
                >
                  <span className="course-stepper-icon" aria-hidden="true">
                    <Wallet size={20} strokeWidth={2.3} />
                  </span>
                  <strong>Payment Plan</strong>
                </button>
              </div>

              {addCourseStep === 1 ? (
                <div className="course-step-caption">
                  Fill the course basics first. Then move to module setup.
                </div>
              ) : null}

              {addCourseStep === 1 ? (
                <div className="course-form-grid">
                  <Field
                    label="Course ID"
                    required
                    hint="Unique identifier used for reports and integrations"
                    error={shouldShowBasicAddCourseError('courseCode') ? addCourseVisibleBasicErrors.courseCode : ''}
                  >
                    <div className="student-id-input-group">
                      <span className="student-id-prefix" aria-hidden="true">{getBranchEntityPrefix(branchProfile?.branchId || branchData?.branchId, 'COU')}</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="001"
                        value={String(addCourseForm.courseCode || '').match(/(\d+)$/)?.[1] || ''}
                        readOnly
                        aria-readonly="true"
                        onBlur={() => markAddCourseTouched('courseCode')}
                        aria-invalid={Boolean(shouldShowBasicAddCourseError('courseCode'))}
                      />
                    </div>
                  </Field>

                  <Field
                    label="Course Type"
                    required
                    as="div"
                    hint="Type a new category or select an existing one"
                    error={shouldShowBasicAddCourseError('courseType') ? addCourseValidationErrors.basic.courseType : ''}
                  >
                    <div className="branch-course-type-picker">
                      <input
                        type="text"
                        placeholder="e.g. Fullstack"
                        value={addCourseForm.courseType}
                        autoComplete="off"
                        onFocus={() => setIsCourseTypeFocused(true)}
                        onChange={(event) => updateAddCourseField('courseType', event.target.value)}
                        onBlur={() => {
                          markAddCourseTouched('courseType')
                          window.setTimeout(() => setIsCourseTypeFocused(false), 120)
                        }}
                        aria-autocomplete="list"
                        aria-expanded={isCourseTypeFocused && matchingCourseTypeOptions.length > 0}
                        aria-invalid={Boolean(shouldShowBasicAddCourseError('courseType'))}
                      />
                      {isCourseTypeFocused && matchingCourseTypeOptions.length > 0 ? (
                        <div className="branch-course-type-suggestions" role="listbox">
                          {matchingCourseTypeOptions.map((courseType) => (
                            <button
                              key={courseType.toLowerCase()}
                              type="button"
                              role="option"
                              aria-selected={courseType.toLowerCase() === String(addCourseForm.courseType || '').trim().toLowerCase()}
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => {
                                updateAddCourseField('courseType', courseType)
                                setIsCourseTypeFocused(false)
                              }}
                            >
                              {courseType}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </Field>

                  <Field
                    label="Course Name"
                    required
                    hint="Required field"
                    error={shouldShowBasicAddCourseError('name') ? addCourseVisibleBasicErrors.name : ''}
                  >
                    <input
                      type="text"
                      placeholder="Enter Course Name"
                      value={addCourseForm.name}
                      onChange={(event) => updateAddCourseField('name', event.target.value)}
                      onBlur={() => markAddCourseTouched('name')}
                      aria-invalid={Boolean(shouldShowBasicAddCourseError('name'))}
                    />
                  </Field>

                  <Field
                    label="Mode"
                    required
                    as="div"
                    hint="Online / Offline / Hybrid"
                    error={shouldShowBasicAddCourseError('mode') ? addCourseValidationErrors.basic.mode : ''}
                  >
                    <div className="branch-course-mode-options" role="radiogroup" aria-label="Course mode">
                      {['Online', 'Offline', 'Hybrid'].map((mode) => {
                        const selected = addCourseForm.mode === mode
                        return (
                          <div
                            key={mode}
                            className={`branch-course-mode-option ${selected ? 'is-selected' : ''}`.trim()}
                          >
                            <button
                              type="button"
                              className="branch-course-mode-checkbox"
                              role="checkbox"
                              aria-checked={selected}
                              aria-label={`${selected ? 'Unselect' : 'Select'} ${mode} course mode`}
                              onClick={() => {
                                updateAddCourseField('mode', selected ? '' : mode)
                                markAddCourseTouched('mode')
                              }}
                            >{selected ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : null}</button>
                            <button
                              type="button"
                              className="branch-course-mode-option-label"
                              onClick={() => {
                                updateAddCourseField('mode', selected ? '' : mode)
                                markAddCourseTouched('mode')
                              }}
                            >{mode}</button>
                          </div>
                        )
                      })}
                    </div>
                  </Field>

                  <Field
                    label="Duration (Months)"
                    required
                    hint="Numbers only"
                    error={shouldShowBasicAddCourseError('duration') ? addCourseValidationErrors.basic.duration : ''}
                  >
                    <div className="course-input-with-suffix">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={addCourseForm.duration}
                        onChange={(event) => updateAddCourseNumericField('duration', event.target.value)}
                        onBlur={() => markAddCourseTouched('duration')}
                        aria-invalid={Boolean(shouldShowBasicAddCourseError('duration'))}
                      />
                      <span>{Number(addCourseForm.duration) === 1 ? 'month' : 'months'}</span>
                    </div>
                  </Field>

                  <Field
                    label="Hours"
                    required
                    hint="Numbers only"
                    error={shouldShowBasicAddCourseError('hours') ? addCourseValidationErrors.basic.hours : ''}
                  >
                    <div className="course-input-with-suffix">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={addCourseForm.hours}
                        onChange={(event) => updateAddCourseNumericField('hours', event.target.value)}
                        onBlur={() => markAddCourseTouched('hours')}
                        aria-invalid={Boolean(shouldShowBasicAddCourseError('hours'))}
                      />
                      <span>{Number(addCourseForm.hours) === 1 ? 'hour' : 'hours'}</span>
                    </div>
                  </Field>

                  <div className="course-field course-field-with-info">
                    <div className="course-field-label">
                      <span>Standard Course Fee</span>
                      <CourseFieldInfoTooltip
                        label="Standard Course Fee"
                        description="The original course fee before discount or special pricing."
                      />
                      <b>*</b>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={addCourseForm.actualFees}
                      onChange={(event) => updateAddCourseNumericField('actualFees', event.target.value)}
                      onBlur={() => markAddCourseTouched('actualFees')}
                      aria-invalid={Boolean(shouldShowBasicAddCourseError('actualFees'))}
                    />
                    <small>Amount: {formatBranchCourseAmountInWords(addCourseForm.actualFees || 0)}</small>
                    {shouldShowBasicAddCourseError('actualFees') ? (
                      <small className="course-field-error">{addCourseValidationErrors.basic.actualFees}</small>
                    ) : null}
                  </div>

                  <Field
                    label="Registration Fee"
                    required
                    hint="Registration fee amount"
                    error={shouldShowBasicAddCourseError('registrationFees') ? addCourseValidationErrors.basic.registrationFees : ''}
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={addCourseForm.registrationFees}
                      onChange={(event) => updateAddCourseNumericField('registrationFees', event.target.value)}
                      onBlur={() => markAddCourseTouched('registrationFees')}
                      aria-invalid={Boolean(shouldShowBasicAddCourseError('registrationFees'))}
                    />
                  </Field>

                  <Field
                    label="Default Discount"
                    hint="Optional"
                    error={shouldShowBasicAddCourseError('discount') ? addCourseValidationErrors.basic.discount : ''}
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={addCourseForm.discount}
                      onChange={(event) => updateAddCourseNumericField('discount', event.target.value)}
                      onBlur={() => markAddCourseTouched('discount')}
                      aria-invalid={Boolean(shouldShowBasicAddCourseError('discount'))}
                    />
                  </Field>

                  <Field
                    label="Academic Test Count"
                    required
                    hint="Required whole number; minimum 1"
                    error={shouldShowBasicAddCourseError('academicTestCount') ? addCourseValidationErrors.basic.academicTestCount : ''}
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={addCourseForm.academicTestCount}
                      onChange={(event) => updateAddCourseNumericField('academicTestCount', event.target.value)}
                      onBlur={() => markAddCourseTouched('academicTestCount')}
                      aria-invalid={Boolean(shouldShowBasicAddCourseError('academicTestCount'))}
                    />
                  </Field>

                  <Field label="Final Fee" hint="Auto calculated from fee + registration - discount">
                    <input type="text" value={addCourseFinalFee} readOnly />
                  </Field>

                  <Field
                    label="Status"
                    required
                    hint="Active or Inactive"
                    error={shouldShowBasicAddCourseError('status') ? addCourseValidationErrors.basic.status : ''}
                  >
                    <select
                      value={addCourseForm.status}
                      onChange={(event) => updateAddCourseField('status', event.target.value)}
                      onBlur={() => markAddCourseTouched('status')}
                      aria-invalid={Boolean(shouldShowBasicAddCourseError('status'))}
                    >
                      <option value="Active">Active</option>
                      <option>Inactive</option>
                    </select>
                  </Field>
                </div>
              ) : addCourseStep === 2 ? (
                <div className="course-model-editor">
                  <div className="course-model-editor-header">
                    <p className="section-kicker">Modules & Submodules</p>
                  </div>

                  <div className="course-model-stage">
                    {courseEditorStage !== 'closed' && activeCourseModel ? (() => {
                      const modelIndex = activeCourseModelIndex
                      const model = activeCourseModel
                      const submodels = Array.isArray(model.submodels) ? model.submodels : []
                      const savedSubmodels = submodels.slice(0, Math.max(selectedSavedSubmodelIndex, 0))
                      const visibleSavedSubmodels = isCourseSubmoduleListExpanded ? savedSubmodels : savedSubmodels.slice(0, 5)
                      const activeSubmodelIndex = Math.min(selectedSavedSubmodelIndex, Math.max(submodels.length - 1, 0))
                      const activeSubmodel = submodels[activeSubmodelIndex] || null
                      const showModuleCancel = modelIndex > 0
                      const showSubmodelCancel = activeSubmodelIndex > 0 || savedSubmodels.length > 0

                      return (
                        <section key={model.id} className="course-model-editor-card is-active is-lead" aria-expanded="true">
                          <div className="course-model-editor-card-header">
                            <div className="course-model-editor-card-heading">
                              <div className="course-model-editor-card-title-row">
                                <div className="course-model-editor-card-badge">{modelIndex + 1}</div>
                                <strong>Module {modelIndex + 1}</strong>
                              </div>
                            </div>
                          </div>

                          <div className="course-model-editor-card-body">
                            {courseEditorStage === 'module' ? (
                              <Field
                                label="Module Name"
                                required
                                error={shouldShowModelNameError(modelIndex) ? addCourseValidationErrors.hierarchy.models?.[modelIndex]?.name : ''}
                              >
                                <input
                                  type="text"
                                  placeholder="Enter module name"
                                  value={model.name || ''}
                                  onChange={(event) => updateAddCourseModelField(modelIndex, 'name', event.target.value)}
                                  onBlur={() => markAddCourseTouched(`model-${modelIndex}-name`)}
                                  aria-invalid={Boolean(shouldShowModelNameError(modelIndex))}
                                />
                              </Field>
                            ) : (
                              <div className="course-module-summary-block">
                                <span className="course-module-summary-label">Module Name</span>
                                <strong>{model.name || `Module ${modelIndex + 1}`}</strong>
                              </div>
                            )}

                            {courseEditorStage === 'submodule' ? (
                              <div className="course-model-editor-submodels">
                                <div className="course-submodel-list-header">
                                  <strong>Sub Modules</strong>
                                  <span>{savedSubmodels.length} saved</span>
                                </div>

                                {savedSubmodels.length ? (
                                  <div className="course-submodule-checklist">
                                    {visibleSavedSubmodels.map((submodel, subIndex) => (
                                      <div key={submodel.id} className="course-submodule-checklist-item">
                                        <button
                                          type="button"
                                          className="course-submodule-checklist-item-body"
                                          onClick={() => handleCourseSubmodelEdit(modelIndex, subIndex)}
                                          aria-label={`Edit submodule ${subIndex + 1}`}
                                        >
                                          <span className="course-submodule-checkmark">
                                            <Check size={14} strokeWidth={3} aria-hidden="true" />
                                          </span>
                                          <div>
                                            <strong>{submodel.name || `Submodule ${subIndex + 1}`}</strong>
                                          </div>
                                        </button>
                                        <div className="course-submodule-checklist-actions">
                                          <button
                                            type="button"
                                            className="course-submodule-checklist-action course-submodule-checklist-edit"
                                            onClick={() => handleCourseSubmodelEdit(modelIndex, subIndex)}
                                            aria-label={`Edit submodule ${subIndex + 1}`}
                                          >
                                            <Pencil size={15} strokeWidth={2.2} />
                                          </button>
                                          <button
                                            type="button"
                                            className="course-submodule-checklist-action course-submodule-checklist-delete"
                                            onClick={() => handleCourseSubmodelDelete(modelIndex, subIndex)}
                                            aria-label={`Delete submodule ${subIndex + 1}`}
                                          >
                                            <Trash2 size={15} strokeWidth={2.2} />
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                ) : null}

                                {savedSubmodels.length > 5 ? (
                                  <button
                                    type="button"
                                    className="course-inline-action course-submodule-list-toggle"
                                    onClick={() => setIsCourseSubmoduleListExpanded((current) => !current)}
                                  >
                                    {isCourseSubmoduleListExpanded ? 'Show less' : `Show more (${savedSubmodels.length - 5})`}
                                  </button>
                                ) : null}

                                {isSubmoduleDraftOpen && activeSubmodel ? (
                                  <div className="course-submodel-row is-active">
                                    <Field
                                      label={`Submodule ${activeSubmodelIndex + 1}`}
                                      required
                                      error={shouldShowSubmodelError(modelIndex, activeSubmodelIndex) ? addCourseValidationErrors.hierarchy.models?.[modelIndex]?.submodels?.[activeSubmodelIndex]?.name : ''}
                                    >
                                      <input
                                        type="text"
                                        placeholder="Enter submodule name"
                                        value={activeSubmodel.name || ''}
                                        ref={activeSubmoduleInputRef}
                                        onChange={(event) => updateAddCourseSubmodelField(modelIndex, activeSubmodelIndex, event.target.value)}
                                        onBlur={() => markAddCourseTouched(`model-${modelIndex}-submodel-${activeSubmodelIndex}-name`)}
                                        aria-invalid={Boolean(shouldShowSubmodelError(modelIndex, activeSubmodelIndex))}
                                      />
                                    </Field>

                                    <div className="course-submodel-footer-actions">
                                      <div className="course-submodel-meta">
                                        <button
                                          type="button"
                                          className="course-inline-action"
                                          onClick={() => handleCourseSubmodelSave(modelIndex)}
                                        >
                                          Save
                                        </button>
                                        {showSubmodelCancel ? (
                                          <button
                                            type="button"
                                            className="course-inline-action course-inline-cancel"
                                            onClick={() => handleCourseSubmodelCancel(modelIndex)}
                                          >
                                            Cancel
                                          </button>
                                        ) : null}
                                      </div>
                                    </div>
                                  </div>
                                ) : null}

                                {isBulkSubmoduleDraftOpen ? (
                                  <div className="course-bulk-submodule-draft">
                                    <div className="course-bulk-submodule-input-column">
                                      <Field
                                        label="Add Submodules"
                                        required
                                        as="div"
                                        hint="Enter one submodule per line"
                                      >
                                        <textarea
                                          className="course-bulk-submodule-textarea"
                                          value={bulkSubmoduleInput}
                                          onChange={(event) => {
                                            setBulkSubmoduleInput(event.target.value)
                                            setBulkSubmoduleFeedback(null)
                                          }}
                                          placeholder={'HTML Basics\nCSS Basics\nJavaScript\nReact Basics\nNode.js Basics'}
                                          rows={7}
                                          aria-label="Add submodules, one per line"
                                        />
                                      </Field>
                                    </div>

                                    <div className="course-bulk-submodule-preview-column">
                                      <div className="course-bulk-submodule-count">
                                        {bulkSubmodulePreview.newNames.length} submodule{bulkSubmodulePreview.newNames.length === 1 ? '' : 's'} ready to add
                                      </div>

                                      {bulkSubmodulePreview.newNames.length ? (
                                        <div className="course-bulk-submodule-preview">
                                          <div className="course-bulk-submodule-preview-heading">Preview</div>
                                          {bulkSubmodulePreview.newNames.map((name) => (
                                            <div key={normalizeBranchSubmoduleKey(name)} className="course-bulk-submodule-preview-item">
                                              <span className="course-submodule-checkmark">
                                                <Check size={14} strokeWidth={3} aria-hidden="true" />
                                              </span>
                                              <span>{name}</span>
                                            </div>
                                          ))}
                                        </div>
                                      ) : (
                                        <div className="course-bulk-submodule-empty-preview">
                                          Add submodule names to see the preview here.
                                        </div>
                                      )}

                                      {bulkSubmodulePreview.duplicateCount || bulkSubmodulePreview.existingNames.length ? (
                                        <div className="course-validation-note course-bulk-submodule-info">
                                          <span>
                                            {bulkSubmodulePreview.duplicateCount ? 'Duplicate entries will be ignored. ' : ''}
                                            {bulkSubmodulePreview.existingNames.length ? 'Some submodules already exist and will be skipped.' : ''}
                                          </span>
                                        </div>
                                      ) : null}

                                      {bulkSubmoduleFeedback ? (
                                        <div className={`course-validation-note ${bulkSubmoduleFeedback.type === 'error' ? 'course-validation-error' : 'course-bulk-submodule-success'}`}>
                                          <span>{bulkSubmoduleFeedback.message}</span>
                                        </div>
                                      ) : null}
                                    </div>

                                    <div className="course-bulk-submodule-actions">
                                      <button type="button" className="course-inline-action course-inline-cancel" onClick={cancelBulkSubmoduleDraft}>
                                        Cancel
                                      </button>
                                      <button
                                        type="button"
                                        className="button button-solid"
                                        onClick={addBulkSubmodulesToCurrentModule}
                                        disabled={!bulkSubmodulePreview.newNames.length}
                                      >
                                        Add Submodules
                                      </button>
                                    </div>
                                  </div>
                                ) : null}

                                {!isBulkSubmoduleDraftOpen && bulkSubmoduleFeedback ? (
                                  <div className="course-validation-note course-bulk-submodule-success">
                                    <span>{bulkSubmoduleFeedback.message}</span>
                                  </div>
                                ) : null}

                                {shouldShowModelSubmodelsError(modelIndex) ? (
                                  <div className="course-validation-note course-validation-error course-model-inline-error">
                                    <span>{addCourseValidationErrors.hierarchy.models?.[modelIndex]?.submodelsError}</span>
                                  </div>
                                ) : null}
                                {!isSubmoduleDraftOpen && !isBulkSubmoduleDraftOpen ? (
                                  <button
                                    type="button"
                                    className="button button-ghost course-add-submodel-button"
                                    onClick={openBulkSubmoduleDraft}
                                  >
                                    + Add Submodules
                                  </button>
                                ) : null}
                              </div>
                            ) : null}
                          </div>

                          <div className="course-model-editor-card-footer">
                            {courseEditorStage === 'module' ? (
                              <>
                                {showModuleCancel ? (
                                  <button
                                    type="button"
                                    className="button button-ghost course-model-editor-card-cancel"
                                    onClick={(event) => {
                                      event.stopPropagation()
                                      handleCourseEditorCancel()
                                    }}
                                  >
                                    Cancel
                                  </button>
                                ) : null}
                                <button
                                  type="button"
                                  className="button button-solid course-model-editor-card-save-next"
                                  onClick={(event) => {
                                    event.stopPropagation()
                                    handleCourseModelSaveAndNext(modelIndex)
                                  }}
                                >
                                  Continue
                                </button>
                              </>
                            ) : !isSubmoduleDraftOpen && !isBulkSubmoduleDraftOpen ? (
                              <button
                                type="button"
                                className="button button-solid course-model-editor-card-save-next"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  handleCourseModuleFinalSave(modelIndex)
                                }}
                              >
                                Save Module
                              </button>
                            ) : null}
                          </div>
                        </section>
                      )
                    })() : null}
                  </div>

                  {courseEditorStage === 'closed' ? (
                    <div className="course-added-modules">
                      <div className="course-added-modules-header">
                        <div>
                          <h5>Modules</h5>
                          <span>{savedCourseRows.length} saved</span>
                        </div>
                        <button
                          type="button"
                          className="course-added-module-add-tile course-added-module-add-tile-inline"
                          onClick={addAddCourseModel}
                        >
                          + Add Module
                        </button>
                      </div>

                      {savedCourseRows.length ? (
                        <div className="course-added-modules-workspace">
                          <aside className="course-added-modules-panel" aria-label="Modules">
                            <div className="course-added-modules-panel-heading">
                              <strong>Modules ({savedCourseRows.length})</strong>
                              <span>Total: {savedHierarchyCalculations.pending ? "?" : "100.00%"}</span>
                            </div>
                            <div className="course-added-modules-list">
                              {savedCourseRows.map((model, modelIndex) => {
                                const submodels = Array.isArray(model.submodels) ? model.submodels : []
                                const isSelected = modelIndex === selectedSavedModelIndex

                                return (
                                  <div key={model.id} className={`course-added-module-select ${isSelected ? 'is-active' : ''}`}>
                                    <button type="button" className="course-added-module-select-main" onClick={() => { setSelectedSavedModelIndex(modelIndex); setIsCourseSubmoduleListExpanded(false) }}>
                                      <span className="course-added-module-select-index">{modelIndex + 1}</span>
                                      <span className="course-added-module-select-copy">
                                        <strong>{model.name || `Module ${modelIndex + 1}`}</strong>
                                        <small>{submodels.length} submodules</small>
                                      </span>
                                      <span className="course-table-percentage">
                                      {formatBranchCoursePercentage(model.percentage)}
                                      </span>
                                    </button>
                                    <div className="course-added-module-select-actions">
                                      <button type="button" onClick={() => selectCourseModel(modelIndex)} aria-label={`Edit module ${modelIndex + 1}`}>
                                        <Pencil size={15} strokeWidth={2.2} />
                                      </button>
                                      <button type="button" className="is-danger" onClick={() => openCourseModuleDeleteConfirm(modelIndex)} disabled={savedCourseRows.length === 1} aria-label={`Delete module ${modelIndex + 1}`}>
                                        <Trash2 size={15} strokeWidth={2.2} />
                                      </button>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                            <div className="course-added-modules-total">
                              <strong>Module Total</strong>
                              <span className="course-table-percentage course-table-percentage--total">{formatBranchCoursePercentage(100)}</span>
                            </div>
                          </aside>

                          {(() => {
                            const selectedModel = savedCourseRows[Math.min(selectedSavedModelIndex, savedCourseRows.length - 1)] || savedCourseRows[0]
                            const selectedModelIndex = Math.max(0, savedCourseRows.indexOf(selectedModel))
                            const selectedSubmodels = Array.isArray(selectedModel?.submodels) ? selectedModel.submodels : []
                            const visibleSelectedSubmodels = isCourseSubmoduleListExpanded ? selectedSubmodels : selectedSubmodels.slice(0, 5)
                            const isAddingInlineSubmodule = inlineSubmoduleEdit?.isNew && inlineSubmoduleEdit?.modelIndex === selectedModelIndex

                            return (
                              <section className="course-added-submodules-panel" aria-label="Submodules">
                                <div className="course-added-submodules-heading">
                                  <div>
                                    <span>Module: {selectedModel?.name || `Module ${selectedModelIndex + 1}`}</span>
                                    <strong>Submodules ({selectedSubmodels.length})</strong>
                                  </div>
                                  <span className="course-table-percentage">
                                    {formatBranchCoursePercentage(selectedModel.percentage)}
                                  </span>
                                </div>
                                <div className="course-added-submodules-list">
                                  {selectedSubmodels.length ? visibleSelectedSubmodels.map((submodel, submoduleIndex) => (
                                    <div className="course-added-submodule-row" key={submodel.id}>
                                      <span className="course-added-module-select-index">{submoduleIndex + 1}</span>
                                      {inlineSubmoduleEdit?.modelIndex === selectedModelIndex && inlineSubmoduleEdit?.submoduleIndex === submoduleIndex ? (
                                        <input
                                          className="course-added-submodule-inline-input"
                                          value={inlineSubmoduleEdit.value}
                                          onChange={(event) => setInlineSubmoduleEdit((current) => ({ ...current, value: event.target.value }))}
                                          onKeyDown={(event) => {
                                            if (event.key === 'Enter') saveInlineSubmoduleEdit()
                                            if (event.key === 'Escape') cancelInlineSubmoduleEdit()
                                          }}
                                          autoFocus
                                          aria-label={`Edit submodule ${submoduleIndex + 1}`}
                                        />
                                      ) : (
                                        <><strong>{submodel.name || `Submodule ${submoduleIndex + 1}`}</strong>
                                        <span className="course-table-percentage">{formatBranchCoursePercentage(submodel.percentage)}</span></>
                                      )}
                                      {inlineSubmoduleEdit?.modelIndex === selectedModelIndex && inlineSubmoduleEdit?.submoduleIndex === submoduleIndex ? (
                                        <>
                                          <button type="button" className="is-save" onClick={saveInlineSubmoduleEdit} aria-label="Save submodule name">
                                            <Check size={16} strokeWidth={2.4} />
                                          </button>
                                          <button type="button" className="is-cancel" onClick={cancelInlineSubmoduleEdit} aria-label="Cancel submodule edit">
                                            <X size={16} strokeWidth={2.4} />
                                          </button>
                                        </>
                                      ) : (
                                        <>
                                          <button type="button" onClick={() => startInlineSubmoduleEdit(selectedModelIndex, submoduleIndex)} aria-label={`Edit submodule ${submoduleIndex + 1}`}>
                                            <Pencil size={16} strokeWidth={2.2} />
                                          </button>
                                          <button type="button" className="is-danger" onClick={() => handleCourseSubmodelDelete(selectedModelIndex, submoduleIndex)} aria-label={`Delete submodule ${submoduleIndex + 1}`}>
                                            <Trash2 size={16} strokeWidth={2.2} />
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  )) : !isAddingInlineSubmodule ? <div className="course-added-submodules-empty">No submodules added yet.</div> : null}
                                  {isAddingInlineSubmodule ? (
                                    <div className="course-added-submodule-row course-added-submodule-row--new">
                                      <span className="course-added-module-select-index">{selectedSubmodels.length + 1}</span>
                                      <input
                                        className="course-added-submodule-inline-input"
                                        value={inlineSubmoduleEdit.value}
                                        onChange={(event) => setInlineSubmoduleEdit((current) => ({ ...current, value: event.target.value }))}
                                        onKeyDown={(event) => {
                                          if (event.key === 'Enter') saveInlineSubmoduleEdit()
                                          if (event.key === 'Escape') cancelInlineSubmoduleEdit()
                                        }}
                                        autoFocus
                                        placeholder="Enter submodule name"
                                        aria-label="New submodule name"
                                      />
                                      <button type="button" className="is-save" onClick={saveInlineSubmoduleEdit} aria-label="Save new submodule">
                                        <Check size={16} strokeWidth={2.4} />
                                      </button>
                                      <button type="button" className="is-cancel" onClick={cancelInlineSubmoduleEdit} aria-label="Cancel new submodule">
                                        <X size={16} strokeWidth={2.4} />
                                      </button>
                                    </div>
                                  ) : null}
                                </div>
                                {selectedSubmodels.length > 5 ? (
                                  <button
                                    type="button"
                                    className="course-added-submodule-add-button course-submodule-list-toggle"
                                    onClick={() => setIsCourseSubmoduleListExpanded((current) => !current)}
                                  >
                                    {isCourseSubmoduleListExpanded ? 'Show less' : `Show more (${selectedSubmodels.length - 5})`}
                                  </button>
                                ) : null}
                                {!isAddingInlineSubmodule ? (
                                  <button type="button" className="course-added-submodule-add-button course-added-submodule-add-button--below" onClick={() => openBulkSubmoduleDraftForModel(selectedModelIndex)}>
                                    + Add Submodules
                                  </button>
                                ) : null}
                              </section>
                            )
                          })()}
                        </div>
                      ) : (
                        <div className="course-added-modules-empty">
                          <p>Click Add Module to add your first module.</p>
                        </div>
                      )}

                    </div>
                  ) : null}
                </div>
              ) : addCourseStep === 3 ? (
                <div className="course-payment-plan-editor">
                  <div className="course-payment-plan-summary-grid">
                    <Field label="Final Fee" hint="Read only">
                      <input
                        type="text"
                        value={addCourseFinalFee ? formatBranchCourseAmount(addCourseFinalFee) : '-'}
                        readOnly
                      />
                    </Field>

                    <Field
                      label="Installment Plans"
                      error={addCoursePaymentPlanVisibleError}
                    >
                      <div
                        ref={paymentPlanDropdownRef}
                        className={`course-payment-plan-dropdown ${isPaymentPlanDropdownOpen ? 'is-open' : ''}`.trim()}
                        aria-invalid={Boolean(addCoursePaymentPlanVisibleError)}
                      >
                        <button
                          type="button"
                          className={`course-payment-plan-dropdown-trigger ${addCoursePaymentPlanSelectedIds.length ? 'has-value' : ''}`.trim()}
                          onClick={() => setIsPaymentPlanDropdownOpen((current) => !current)}
                          aria-expanded={isPaymentPlanDropdownOpen}
                          aria-label="Select Installment Plans"
                        >
                          <span className="course-payment-plan-dropdown-trigger-copy">
                            <strong>
                              {addCoursePaymentPlanSelectedIds.length
                                ? `${addCoursePaymentPlanSelectedIds.length} selected`
                                : 'Select Payment Plan'}
                            </strong>
                            {addCoursePaymentPlanSelectedIds.length ? <small>Plans selected</small> : null}
                          </span>
                          <ChevronDown size={18} strokeWidth={2.2} className={isPaymentPlanDropdownOpen ? 'is-open' : ''} aria-hidden="true" />
                        </button>

                        {isPaymentPlanDropdownOpen ? (
                          <div className="course-payment-plan-dropdown-panel" role="group" aria-label="Payment plan options">
                            <div className="course-payment-plan-select-all-row">
                              <strong>Select installment plans</strong>
                              <button
                                type="button"
                                className="course-payment-plan-select-all-button"
                                onClick={() => {
                                  markAddCourseTouched('paymentPlans')
                                  const allPlanIds = addCoursePaymentPlanOptions.map((template) => String(template.id || '').trim()).filter(Boolean)
                                  const allSelected = allPlanIds.length > 0 && allPlanIds.every((id) => addCoursePaymentPlanSelectedIds.includes(id))
                                  updateAddCoursePaymentPlanSelections(allSelected ? [] : allPlanIds)
                                }}
                                disabled={!addCoursePaymentPlanOptions.length}
                              >
                                {addCoursePaymentPlanOptions.length > 0 && addCoursePaymentPlanOptions.every((template) => addCoursePaymentPlanSelectedIds.includes(String(template.id || '').trim())) ? 'Clear all' : 'Select all'}
                              </button>
                            </div>
                            <div
                              className="course-payment-plan-checklist"
                              role="group"
                              aria-label="Select payment plan"
                              aria-invalid={Boolean(addCoursePaymentPlanVisibleError)}
                            >
                              {isBranchInstallmentTemplatesLoading ? (
                                <div className="course-payment-plan-checklist-empty">No payment plans found</div>
                              ) : null}

                              {!isBranchInstallmentTemplatesLoading && !addCoursePaymentPlanOptions.length ? (
                                <div className="course-payment-plan-checklist-empty">No payment plans found</div>
                              ) : null}

                              {addCoursePaymentPlanOptions.map((template) => {
                                const templateId = String(template.id || '').trim()
                                const checked = addCoursePaymentPlanSelectedIds.includes(templateId)

                                return (
                                  <label
                                    key={templateId}
                                    className={`course-payment-plan-checklist-item ${checked ? 'is-checked' : ''}`.trim()}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={(event) => {
                                        markAddCourseTouched('paymentPlans')
                                        const nextSelected = new Set(addCoursePaymentPlanSelectedIds)
                                        if (event.target.checked) {
                                          nextSelected.add(templateId)
                                        } else {
                                          nextSelected.delete(templateId)
                                        }
                                        updateAddCoursePaymentPlanSelections(Array.from(nextSelected))
                                      }}
                                    />
                                    <span className="course-payment-plan-checkmark" aria-hidden="true">
                                      {checked ? <Check size={12} strokeWidth={3} /> : null}
                                    </span>
                                    <span className="course-payment-plan-checklist-copy">
                                      <strong>{template.templateName || `${template.installmentCount || 1} Installments`}</strong>
                                    </span>
                                  </label>
                                )
                              })}

                            </div>

                            <div className="course-payment-plan-dropdown-footer">
                              <span>{addCoursePaymentPlanSelectedIds.length} selected</span>
                              <div className="course-payment-plan-footer-actions">
                                <button
                                  type="button"
                                  className="course-payment-plan-save-button"
                                  onClick={saveAddCoursePaymentPlans}
                                  disabled={!addCoursePaymentPlanSelectedIds.length}
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  className="course-payment-plan-clear-button"
                                  onClick={() => {
                                    clearAddCoursePaymentPlans()
                                    setIsPaymentPlanDropdownOpen(true)
                                  }}
                                  disabled={!addCoursePaymentPlanSelectedIds.length}
                                >
                                  Clear All
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : null}

                      </div>
                    </Field>

                    {branchInstallmentTemplatesError ? (
                      <div className="course-validation-note">
                        <span>{branchInstallmentTemplatesError}</span>
                      </div>
                    ) : null}
                  </div>

                  {addCourseSavedPaymentPlanDisplayPlans.length ? (
                    <div className="course-payment-plan-saved-section">
                      <div className="course-payment-plan-saved-header">
                        <span>Selected Plans ({addCourseSavedPaymentPlanDisplayPlans.length})</span>
                      </div>

                      <div className="course-payment-plan-saved-list">
                        {addCourseSavedPaymentPlanDisplayPlans.map((plan, planIndex) => {
                          const planId = String(plan.id || `${plan.type}-${planIndex}`).trim()
                          const isOpen = addCourseSavedPaymentPlanId === planId
                          const effectiveInstallments = Array.isArray(plan.installments) ? plan.installments : []
                          const installmentLabel = plan.installmentCountLabel
                            ? `${plan.installmentCountLabel} ${Number(plan.installmentCountLabel) === 1 ? 'Installment' : 'Installments'}`
                            : 'Set count'

                          return (
                            <article key={planId} className={`course-payment-plan-saved-card ${isOpen ? 'is-open' : ''}`.trim()}>
                              <button
                                type="button"
                                className="course-payment-plan-saved-card-trigger"
                                onClick={() => {
                                  setAddCourseSavedPaymentPlanId((current) => (current === planId ? '' : planId))
                                }}
                              >
                                <span className="course-payment-plan-saved-card-copy">
                                  <strong>{plan.templateName || 'Payment Plan'}</strong>
                                  <small>Installment plan</small>
                                </span>
                                <span className="course-payment-plan-saved-card-arrow" aria-hidden="true">
                                  <ChevronRight size={18} strokeWidth={2.2} />
                                </span>
                              </button>

                              {isOpen ? (
                                <div className="course-payment-plan-saved-card-body">
                                  <div className="course-payment-plan-meta">
                                    <span>{plan.dueRule || 'Admission'}</span>
                                  </div>

                                  <div className="course-payment-plan-count-inline">
                                    {installmentLabel}
                                  </div>

                                  {effectiveInstallments.length ? (
                                    <div className="course-payment-plan-table-shell">
                                      <table className="course-payment-plan-table">
                                        <thead>
                                          <tr>
                                            <th>Installment</th>
                                            <th>Amount</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {effectiveInstallments.map((amount, installmentIndex) => (
                                            <tr key={`${plan.id}-${installmentIndex}`}>
                                              <td>Installment {installmentIndex + 1}</td>
                                              <td>{formatBranchCourseAmount(amount)}</td>
                                            </tr>
                                          ))}
                                          <tr className="course-payment-plan-total-row">
                                            <td><strong>Total</strong></td>
                                            <td><strong>{formatBranchCourseAmount(String(getBranchInstallmentAmountTotal(effectiveInstallments)))}</strong></td>
                                          </tr>
                                        </tbody>
                                      </table>
                                    </div>
                                  ) : (
                                    <div className="course-payment-plan-checklist-empty">
                                      No installment rows found for this plan.
                                    </div>
                                  )}
                                </div>
                              ) : null}
                            </article>
                          )
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="course-added-modules-empty course-payment-plan-empty-state">
                      <p><strong>Select a payment plan</strong> to view its details.</p>
                    </div>
                  )}
                </div>
              ) : null}

              {addCourseError ? (
                <div className="course-validation-note course-validation-error">
                  <span>{addCourseError}</span>
                </div>
              ) : null}

              <div className="course-form-actions">
                {addCourseStep === 1 ? (
                  <button type="button" className="button button-solid" onClick={handleCourseBasicNext} disabled={isAddCourseSaving}>
                    Next
                  </button>
                ) : addCourseStep === 2 ? (
                  <div className="course-form-actions-group">
                    <button type="button" className="button button-ghost" onClick={() => { setAddCourseStep(1); setIsCourseSubmoduleListExpanded(false) }} disabled={isAddCourseSaving}>
                      Back
                    </button>
                    <button type="button" className="button button-solid" onClick={handleCourseModulesNext} disabled={isAddCourseSaving}>
                      Next
                    </button>
                  </div>
                ) : (
                  <div className="course-form-actions-group">
                    <button type="button" className="button button-ghost" onClick={resetAddCourseForm} disabled={isAddCourseSaving}>
                      Reset
                    </button>
                    <button type="button" className="button button-ghost" onClick={() => { setAddCourseStep(2); setIsCourseSubmoduleListExpanded(false) }} disabled={isAddCourseSaving}>
                      Back
                    </button>
                    <button type="button" className="button button-solid" onClick={triggerAddCourseSubmit} disabled={isAddCourseSaving || courseCalculations.pending || Boolean(courseCalculations.error)}>
                      <span className="course-save-button-content">
                        {isAddCourseSaving ? <Loader2 size={16} className="course-save-spinner" aria-hidden="true" /> : null}
                        {isAddCourseSaving ? (editingCourseId ? 'Updating...' : 'Saving...') : editingCourseId ? 'Update Course' : 'Save Course'}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="course-modal-close"
                onClick={closeAddCourseModal}
                aria-label="Close course form"
                disabled={isAddCourseSaving}
              >
                <X size={22} strokeWidth={2} />
              </button>
            </form>
          </div>
        ) : null}





        {/* STEP 5 — ASSIGN FACULTY MODAL */}
        {isAssignFacultyOpen ? (() => {
          const FACULTY_PER_PAGE = 3
          const totalFacultyPages = Math.max(1, Math.ceil(facultyList.length / FACULTY_PER_PAGE))
          const safeAssignPage = Math.min(assignFacultyPage, totalFacultyPages)
          const facultyStart = (safeAssignPage - 1) * FACULTY_PER_PAGE
          const visibleFaculty = facultyList.slice(facultyStart, facultyStart + FACULTY_PER_PAGE)

          return (
            <div
              className="branch-modal-backdrop"
              role="presentation"

            >
              <div
                className="assign-faculty-modal-v2"
                role="dialog"
                aria-modal="true"
                aria-labelledby="assign-faculty-title"
                onClick={(event) => event.stopPropagation()}
              >
                {/* Close button */}
                <button
                  type="button"
                  className="assign-faculty-v2-close"
                  aria-label="Close assign faculty modal"
                  onClick={closeAssignFacultyModal}
                >
                  <X size={22} strokeWidth={2} />
                </button>

                {/* Header */}
                <div className="assign-faculty-v2-header">
                  <span className="assign-faculty-v2-kicker">ASSIGN FACULTY</span>
                  <h2 id="assign-faculty-title">
                    {assignFacultyCourse?.name || 'Course'}
                  </h2>
                  <div className="assign-faculty-v2-course-meta">
                    <span className="assign-faculty-v2-meta-pill">
                      <Code2 size={13} strokeWidth={2.4} />
                      {assignFacultyCourse?.courseCode || '-'}
                    </span>
                    <span className="assign-faculty-v2-meta-pill">
                      <BookOpen size={13} strokeWidth={2.4} />
                      {assignFacultyCourse?.name || '-'}
                    </span>
                  </div>
                </div>

                {/* Faculty cards — vertical list */}
                <div className="assign-faculty-v2-body">
                  <div className="assign-faculty-v2-label">
                    Select Faculty
                    <span className="assign-faculty-v2-count">
                      {selectedFacultyIds.length} selected
                    </span>
                  </div>

                  {facultyList.length > 0 ? (
                    <div className="assign-faculty-v2-cards">
                      {visibleFaculty.map((faculty) => {
                        const isChecked = selectedFacultyIds.includes(faculty.id)
                        return (
                          <label
                            key={faculty.id}
                            className={`assign-faculty-v2-card ${isChecked ? 'is-selected' : ''}`.trim()}
                          >
                            <input
                              type="checkbox"
                              className="assign-faculty-v2-checkbox"
                              checked={isChecked}
                              onChange={() => toggleFacultySelection(faculty.id)}
                            />
                            <span className="assign-faculty-v2-check-icon">
                              {isChecked ? <CheckCircle2 size={20} strokeWidth={2.4} /> : <CircleDot size={20} strokeWidth={1.8} />}
                            </span>
                            <div className="assign-faculty-v2-card-info">
                              <strong>{faculty.name}</strong>
                              <small>{faculty.id}</small>
                            </div>
                          </label>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="assign-faculty-v2-empty">
                      No faculty found. Add faculty in the Faculty tab first.
                    </div>
                  )}

                  {/* Pagination */}
                  {totalFacultyPages > 1 ? (
                    <div className="assign-faculty-v2-pagination">
                      <button
                        type="button"
                        className="assign-faculty-v2-page-btn"
                        disabled={safeAssignPage === 1}
                        onClick={() => setAssignFacultyPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft size={16} strokeWidth={2.5} />
                        Prev
                      </button>

                      <div className="assign-faculty-v2-page-dots">
                        {getPageNumberWindow(totalFacultyPages, safeAssignPage, 2).map((page) => (
                          <button
                            key={page}
                            type="button"
                            className={`assign-faculty-v2-dot ${page === safeAssignPage ? 'is-active' : ''}`.trim()}
                            onClick={() => setAssignFacultyPage(page)}
                            aria-label={`Page ${page}`}
                            aria-current={page === safeAssignPage ? 'page' : undefined}
                          >
                            {page}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="assign-faculty-v2-page-btn"
                        disabled={safeAssignPage === totalFacultyPages}
                        onClick={() => setAssignFacultyPage((p) => Math.min(totalFacultyPages, p + 1))}
                      >
                        Next
                        <ChevronRight size={16} strokeWidth={2.5} />
                      </button>
                    </div>
                  ) : null}
                </div>

                {/* Footer */}
                <div className="assign-faculty-v2-footer">
                  <button
                    type="button"
                    className="assign-faculty-v2-cancel"
                    onClick={closeAssignFacultyModal}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="assign-faculty-v2-submit"
                    onClick={handleAssignFaculty}
                    disabled={isAssignFacultySaving}
                  >
                    {isAssignFacultySaving ? 'Assigning...' : `Assign Faculty (${selectedFacultyIds.length})`}
                  </button>
                </div>
              </div>
            </div>
          )
        })() : null}


        {/* ASSIGN FACULTY SUCCESS POPUP */}
        {assignFacultySuccess ? (
          <div
            className="branch-modal-backdrop"
            role="presentation"
          >
            <div
              className="assign-faculty-success-popup"
              role="dialog"
              aria-modal="true"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="assign-faculty-success-icon">
                <CheckCircle2 size={40} strokeWidth={2} />
              </div>

              <h3>Faculty Assigned!</h3>

              <p className="assign-faculty-success-course">
                {assignFacultySuccess.courseName}
              </p>

              <p className="assign-faculty-success-detail">
                {assignFacultySuccess.facultyNames.length > 0
                  ? <>Assigned to: <strong>{assignFacultySuccess.facultyNames.join(', ')}</strong></>
                  : 'All faculty removed from this course.'}
              </p>

              <button
                type="button"
                className="assign-faculty-success-btn"
                onClick={() => setAssignFacultySuccess(null)}
              >
                OK
              </button>
            </div>
          </div>
        ) : null}

        {viewCourse ? (
          <div
            className="branch-course-drawer-backdrop"
            role="presentation"
          >
            <aside
              className="branch-course-view-drawer"
              role="dialog"
              aria-modal="true"
              aria-labelledby="branch-course-view-title"
              onClick={(event) => event.stopPropagation()}
            >
              {/* Header */}
              <div className="branch-course-view-drawer-header">
                <div className="branch-course-header-content">
                  <p className="section-kicker">COURSE DETAILS</p>
                  <h2 id="branch-course-view-title">{viewCourse.name || 'Course'}</h2>
                  <span className="branch-course-view-code">{viewCourse.courseCode || '-'}</span>
                </div>

                <div className="branch-course-view-header-actions">
                  <div className="branch-course-view-header-actions-row">
                    <strong
                      className={`branch-course-status-pill ${String(viewCourse.status || 'Active').toLowerCase()}`}
                    >
                      {viewCourse.status || 'Active'}
                    </strong>

                    <button
                      type="button"
                      className="branch-course-view-close"
                      onClick={closeViewCourseDrawer}
                      aria-label="Close course details"
                    >
                      <X size={22} strokeWidth={2} />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="branch-course-view-edit"
                    onClick={() => {
                      closeViewCourseDrawer()
                      openEditCourseModal(viewCourse)
                    }}
                  >
                    Edit Course
                  </button>
                </div>
              </div>

              <div className="branch-course-view-body">
                <div className="branch-course-view-tabs" role="tablist" aria-label="Course details tabs">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewCourseTab === 'basic'}
                    className={`branch-course-view-tab ${viewCourseTab === 'basic' ? 'is-active' : ''}`}
                    onClick={() => setViewCourseTab('basic')}
                  >
                    Basic Details
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewCourseTab === 'modules'}
                    className={`branch-course-view-tab ${viewCourseTab === 'modules' ? 'is-active' : ''}`}
                    onClick={() => setViewCourseTab('modules')}
                  >
                    Modules &amp; Submodules
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewCourseTab === 'paymentPlans'}
                    className={`branch-course-view-tab ${viewCourseTab === 'paymentPlans' ? 'is-active' : ''}`}
                    onClick={() => setViewCourseTab('paymentPlans')}
                  >
                    Payment Plan
                  </button>
                </div>

                <div className={`branch-course-view-content ${viewCourseTab === 'modules' ? 'is-modules-view' : ''}`.trim()}>
                  {viewCourseTab === 'basic' ? (
                    <div className="branch-course-view-table" role="table" aria-label="Course details">
                      <div className="branch-course-view-table-header" role="row">
                        <div className="branch-course-view-table-head" role="columnheader">DETAILS</div>
                        <div className="branch-course-view-table-head" role="columnheader">INFORMATION</div>
                      </div>

                      <div className="branch-course-view-row" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <BookOpen size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Course Type</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong>{viewCourse.courseType || '-'}</strong>
                        </div>
                      </div>

                      <div className="branch-course-view-row" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <Monitor size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Mode</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong>{viewCourse.mode || '-'}</strong>
                        </div>
                      </div>

                      <div className="branch-course-view-row" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <CalendarDays size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Duration</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong>
                            {viewCourse.duration
                              ? `${viewCourse.duration} month${viewCourse.duration === '1' ? '' : 's'}`
                              : '-'}
                          </strong>
                        </div>
                      </div>

                      <div className="branch-course-view-row" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <Clock3 size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Hours</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong>
                            {viewCourse.hours
                              ? `${viewCourse.hours} hour${viewCourse.hours === '1' ? '' : 's'}`
                              : '-'}
                          </strong>
                        </div>
                      </div>

                      <div className="branch-course-view-row" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <IndianRupee size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Standard Course Fee</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong>{formatBranchCourseAmount(viewCourse.actualFees)}</strong>
                        </div>
                      </div>

                      <div className="branch-course-view-row" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <IndianRupee size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Registration Fee</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong>{formatBranchCourseAmount(viewCourse.registrationFees)}</strong>
                        </div>
                      </div>

                      <div className="branch-course-view-row" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <BadgePercent size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Discount</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong>{formatBranchCourseAmount(viewCourse.discount || '0')}</strong>
                        </div>
                      </div>

                      <div className="branch-course-view-row is-highlight" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <IndianRupee size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Final Fee</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong>{formatBranchCourseFinalFee(viewCourse)}</strong>
                        </div>
                      </div>

                      {(() => {
                        const assignedFaculty = Array.isArray(viewCourse.assignedFaculty)
                          ? viewCourse.assignedFaculty.filter((faculty) => faculty?.name || faculty?.facultyId)
                          : []
                        const label = assignedFaculty.length === 1 ? 'Assigned Faculty' : 'Assigned Faculties'
                        return (
                          <div className="branch-course-view-row" role="row">
                            <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                              <Users size={20} strokeWidth={2.1} aria-hidden="true" />
                              <span>{label}</span>
                            </div>
                            <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                              {assignedFaculty.length ? (
                                <div className="branch-course-view-assigned-faculty-list">
                                  {assignedFaculty.map((faculty) => (
                                    <span key={faculty.id || faculty.facultyId || faculty.name}>
                                      {faculty.name || faculty.facultyName || faculty.facultyId}
                                    </span>
                                  ))}
                                </div>
                              ) : <strong>Not Assigned</strong>}
                            </div>
                          </div>
                        )
                      })()}

                      {/* <div className="branch-course-view-row" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <Tag size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Installment Template</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong>{viewCourseInstallmentTemplate.templateName || '-'}</strong>
                        </div>
                      </div>

                      <div className="branch-course-view-row" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <BadgeInfo size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Installment Count</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong>{viewCourseInstallmentTemplate.installmentCount || '-'}</strong>
                        </div>
                      </div>

                      <div className="branch-course-view-row" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <Shield size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Due Rule</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong>{viewCourseInstallmentTemplate.dueRule || '-'}</strong>
                        </div>
                      </div>

                      <div className="branch-course-view-row" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <BadgePercent size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Customizable</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong>{viewCourseInstallmentTemplate.allowCustomization ? 'Yes' : 'No'}</strong>
                        </div>
                      </div>

                      <div className="branch-course-view-row" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <RefreshCcw size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Installments</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong className="branch-course-view-installment-list">
                            {(Array.isArray(viewCourseInstallmentTemplate.installments) && viewCourseInstallmentTemplate.installments.length)
                              ? viewCourseInstallmentTemplate.installments.map((amount, index) => (
                                <span key={`${viewCourse.id || 'course'}-installment-${index}`}>
                                  {index + 1}. {formatBranchCourseAmount(amount)}
                                </span>
                              ))
                              : '-'}
                          </strong>
                        </div>
                      </div> */}

                      <div className="branch-course-view-row" role="row">
                        <div className="branch-course-view-cell branch-course-view-cell-label" role="cell">
                          <CalendarDays size={20} strokeWidth={2.1} aria-hidden="true" />
                          <span>Created At</span>
                        </div>
                        <div className="branch-course-view-cell branch-course-view-cell-value" role="cell">
                          <strong>{formatBranchCourseDate(viewCourse.createdAt)}</strong>
                        </div>
                      </div>
                    </div>
                  ) : viewCourseTab === 'paymentPlans' ? (
                    <section className="branch-course-view-payment-plan-section" aria-label="Payment plans">
                      <div className="branch-course-view-payment-plan-summary">
                        <span>Final Fee</span>
                        <strong>{formatBranchCourseAmount(viewCourseFinalFeeValue)}</strong>
                      </div>

                      {viewCoursePaymentPlans.length ? (
                        <div className="course-payment-plan-saved-list branch-course-view-payment-plan-list">
                          {viewCoursePaymentPlans.map((plan, planIndex) => {
                            const planId = String(plan.id || `${plan.type}-${planIndex}`).trim()
                            const isOpen = viewCoursePaymentPlanOpenId === planId
                            const rawInstallmentCount = String(plan.installmentCount || '').trim()
                            const installments = Array.isArray(plan.installments) ? plan.installments : []

                            return (
                              <article key={planId} className={`course-payment-plan-saved-card ${isOpen ? 'is-open' : ''}`.trim()}>
                                <button
                                  type="button"
                                  className="course-payment-plan-saved-card-trigger"
                                  onClick={() => {
                                    setViewCoursePaymentPlanOpenId((current) => (current === planId ? '' : planId))
                                  }}
                                >
                                  <span className="course-payment-plan-saved-card-copy">
                                    <strong>{plan.templateName || 'Payment Plan'}</strong>
                                    <small>{plan.type === 'custom' ? 'Manual installment count' : 'Installment plan'}</small>
                                  </span>
                                  <span className="course-payment-plan-saved-card-arrow" aria-hidden="true">
                                    <ChevronRight size={18} strokeWidth={2.2} />
                                  </span>
                                </button>

                                {isOpen ? (
                                  <div className="course-payment-plan-saved-card-body">
                                    <div className="course-payment-plan-meta">
                                      <span>{plan.dueRule || 'Admission'}</span>
                                      <small>{plan.type === 'custom' ? 'Custom' : 'Template'}</small>
                                    </div>

                                    <div className="course-payment-plan-count-inline">
                                      {rawInstallmentCount
                                        ? `${rawInstallmentCount} ${Number(rawInstallmentCount) === 1 ? 'Installment' : 'Installments'}`
                                        : 'Set count'}
                                    </div>

                                    {installments.length ? (
                                      <div className="course-payment-plan-table-shell">
                                        <table className="course-payment-plan-table">
                                          <thead>
                                            <tr>
                                              <th>Installment</th>
                                              <th>Amount</th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {installments.map((amount, installmentIndex) => (
                                              <tr key={`${planId}-${installmentIndex}`}>
                                                <td>Installment {installmentIndex + 1}</td>
                                                <td>{formatBranchCourseAmount(amount)}</td>
                                              </tr>
                                            ))}
                                            <tr className="course-payment-plan-total-row">
                                              <td><strong>Total</strong></td>
                                              <td><strong>{formatBranchCourseAmount(String(getBranchInstallmentAmountTotal(installments)))}</strong></td>
                                            </tr>
                                          </tbody>
                                        </table>
                                      </div>
                                    ) : (
                                      <div className="course-payment-plan-checklist-empty">
                                        No installment data available for this plan.
                                      </div>
                                    )}
                                  </div>
                                ) : null}
                              </article>
                            )
                          })}
                        </div>
                      ) : (
                        <div className="course-added-modules-empty">
                          <p>No payment plans were saved for this course.</p>
                        </div>
                      )}
                    </section>
                  ) : (
                    <section className="branch-course-view-hierarchy" aria-label="Modules and submodules">
                      <div className="branch-course-view-hierarchy-header">
                        <div>
                          <p>Modules &amp; Submodules</p>
                          <strong>{viewCourseModels.length} Total Modules</strong>
                        </div>
                      </div>

                      {viewCourseModels.length ? (
                        <div className="branch-course-view-models">
                          {viewCourseModels.map((model, modelIndex) => {
                            const isExpanded = expandedViewCourseModuleIds.includes(model.id)

                            return (
                              <article
                                key={model.id}
                                className={`branch-course-view-model-card ${isExpanded ? 'is-expanded' : ''}`.trim()}
                              >
                                <div className="branch-course-view-model-row" role="row">
                                  <div className="branch-course-view-model-cell branch-course-view-model-cell-module" role="cell">
                                    <span>Module {modelIndex + 1}</span>
                                  </div>

                                  <div className="branch-course-view-model-cell branch-course-view-model-cell-name" role="cell">
                                    <div className="branch-course-view-model-name-copy">
                                      <strong>{model.name || `Module ${modelIndex + 1}`}</strong>
                                      <small>{model.submodels.length} submodule{model.submodels.length === 1 ? '' : 's'}</small>
                                    </div>
                                  </div>

                                  <div className="branch-course-view-model-cell branch-course-view-model-cell-percentage" role="cell">
                                    <b>{formatBranchCoursePercentage(model.percentage)}</b>
                                  </div>

                                  <div className="branch-course-view-model-cell branch-course-view-model-cell-actions" role="cell">
                                    <button
                                      type="button"
                                      className="branch-course-view-module-toggle"
                                      onClick={() => toggleViewCourseModule(model.id)}
                                      aria-expanded={isExpanded}
                                      aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${model.name || `Module ${modelIndex + 1}`}`}
                                    >
                                      {isExpanded ? (
                                        <ChevronDown size={18} strokeWidth={2.4} aria-hidden="true" />
                                      ) : (
                                        <ChevronRight size={18} strokeWidth={2.4} aria-hidden="true" />
                                      )}
                                    </button>
                                  </div>
                                </div>

                                {isExpanded ? (
                                  <div className="branch-course-view-submodels">
                                    {model.submodels.length ? (
                                      model.submodels.map((submodel, submodelIndex) => (
                                      <div key={submodel.id} className="branch-course-view-submodel">
                                        <div>
                                            <span className="branch-course-view-submodel-index">
                                              {String(submodelIndex + 1).padStart(2, '0')}
                                            </span>
                                            <strong>{submodel.name || `Submodel ${submodelIndex + 1}`}</strong>
                                            <span className="branch-course-view-submodel-percentage" title="Weight within this module">{formatBranchCoursePercentage(submodel.percentage)}</span>
                                          </div>
                                        </div>
                                      ))
                                    ) : (
                                      <div className="branch-course-view-submodel is-empty">
                                        <div>
                                          <span>Submodules</span>
                                          <strong>No submodules added</strong>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                ) : null}
                              </article>
                            )
                          })}

                          <article className="branch-course-view-model-card branch-course-view-model-card--total" aria-label="Module total">
                            <div className="branch-course-view-model-row branch-course-view-model-row--total" role="row">
                              <div className="branch-course-view-model-cell branch-course-view-model-cell-total-label" role="cell">
                                <strong>Module Total</strong>
                              </div>

                              <div className="branch-course-view-model-cell branch-course-view-model-cell-total-percentage" role="cell">
                                <strong className="branch-course-view-total-percentage">100.00%</strong>
                              </div>
                            </div>
                          </article>
                        </div>
                      ) : (
                        <div className="branch-course-view-empty-state">
                          No modules added for this course.
                        </div>
                      )}
                    </section>
                  )}
                </div>
              </div>

              {/* 12. Bottom Buttons */}
              <div className="branch-course-view-footer">

                {/* <button
          type="button"
          className="button button-ghost"
          onClick={closeViewCourseDrawer}
        >
          Close
        </button> */}

              </div>
            </aside>
          </div>
        ) : null}
        {courseSaveSuccess ? (
          <div className="branch-modal-backdrop" role="presentation" onClick={closeCourseSaveSuccess}>
            <div
              className="branch-success-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="branch-course-success-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="branch-modal-close"
                aria-label="Close success popup"
                onClick={closeCourseSaveSuccess}
              >
                <X size={22} strokeWidth={2} />
              </button>

              <div className="branch-success-hero" aria-hidden="true">
                <span className="branch-success-hero-ring" />
                <span className="branch-success-hero-icon">
                  <CheckCircle2 size={30} strokeWidth={2.1} />
                </span>
              </div>

              <div className="branch-success-copy">
                <p className="branch-success-kicker">Success</p>
                <h2 id="branch-course-success-title">{courseSaveSuccess.title}</h2>
                <p>{courseSaveSuccess.message}</p>
              </div>

              <div className="branch-success-actions">
                <button type="button" className="branch-success-secondary" onClick={closeCourseSaveSuccess}>
                  Close
                </button>
                <button type="button" className="branch-success-primary" onClick={closeCourseSaveSuccess}>
                  OK
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {isCourseHierarchyNextConfirmOpen ? (
          <div className="branch-modal-backdrop" role="presentation">
            <div
              className="course-module-delete-modal course-hierarchy-next-confirm-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="course-hierarchy-next-confirm-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="branch-modal-close"
                aria-label="Close module save confirmation"
                onClick={() => setIsCourseHierarchyNextConfirmOpen(false)}
              >
                <X size={22} strokeWidth={2} />
              </button>
              <p className="course-module-delete-kicker">Module not saved</p>
              <h2 id="course-hierarchy-next-confirm-title">Save this module before moving on?</h2>
              <div className="branch-modal-actions">
                <button
                  type="button"
                  className="branch-modal-cancel"
                  onClick={discardCourseHierarchyAndContinue}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="branch-modal-submit"
                  onClick={saveCourseHierarchyAndContinue}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {isCourseEditConfirmOpen ? (
          <div className="branch-modal-backdrop" role="presentation">
            <div
              className="course-confirmation-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="branch-edit-course-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="branch-modal-close"
                aria-label="Close edit confirmation"
                onClick={() => setIsCourseEditConfirmOpen(false)}
              >
                <X size={22} strokeWidth={2} />
              </button>
              <p className="course-confirmation-kicker">Course Management</p>
              <h2 id="branch-edit-course-title">Edit Course?</h2>
              <p className="course-confirmation-description">Are you sure you want to save changes to this course?</p>
              <p className="course-confirmation-supporting">This will update the course details in Course Management. Please review your changes before continuing.</p>
              <div className="branch-modal-actions">
                <button type="button" className="branch-modal-cancel" onClick={() => setIsCourseEditConfirmOpen(false)}>Cancel</button>
                <button type="button" className="branch-modal-submit" onClick={confirmCourseEditSave}>Yes, Update</button>
              </div>
            </div>
          </div>
        ) : null}

        {courseDeleteTarget ? (
          <div className="branch-modal-backdrop" role="presentation">
            <div
              className="course-confirmation-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="branch-delete-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="branch-modal-close"
                aria-label="Close delete confirmation"
                onClick={isCourseDeleting ? undefined : closeDeleteCourseConfirm}
                disabled={isCourseDeleting}
              >
                <X size={22} strokeWidth={2} />
              </button>



              <p className="course-confirmation-kicker">Course Management</p>
              <h2 id="branch-delete-title">Delete Course?</h2>
              <p className="course-confirmation-description">Are you sure you want to delete this course?</p>

              {courseActionError ? <p className="branch-delete-copy" style={{ color: '#dc2626' }}>{courseActionError}</p> : null}

              <div className="branch-modal-actions">
                <button
                  type="button"
                  className="branch-modal-cancel"
                  onClick={closeDeleteCourseConfirm}
                  disabled={isCourseDeleting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="branch-modal-submit is-danger"
                  onClick={handleDeleteCourseConfirm}
                  disabled={isCourseDeleting}
                >
                  {isCourseDeleting ? 'Deleting...' : 'Yes, Delete'}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* ── STUDENT VIEW DRAWER ── */}
        {courseModuleDeleteTarget ? (
          <div className="branch-modal-backdrop" role="presentation">
            <div
              className="course-module-delete-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="course-module-delete-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="branch-modal-close"
                aria-label="Close delete confirmation"
                onClick={closeCourseModuleDeleteConfirm}
              >
                <X size={22} strokeWidth={2} />
              </button>

              <p className="course-module-delete-kicker">Delete module</p>
              <h2 id="course-module-delete-title">Are you sure you want to delete this module?</h2>
              <p className="branch-delete-copy">
                {courseModuleDeleteTarget.label} will be removed along with its submodules.
              </p>

              <div className="branch-modal-actions">
                <button
                  type="button"
                  className="branch-modal-cancel"
                  onClick={closeCourseModuleDeleteConfirm}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="branch-modal-submit is-danger"
                  onClick={handleCourseModuleDeleteConfirm}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {courseSubmoduleDeleteTarget ? (
          <div className="branch-modal-backdrop" role="presentation">
            <div
              className="course-module-delete-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="course-submodule-delete-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="branch-modal-close"
                aria-label="Close delete confirmation"
                onClick={closeCourseSubmoduleDeleteConfirm}
              >
                <X size={22} strokeWidth={2} />
              </button>

              <p className="course-module-delete-kicker">Delete submodule</p>
              <h2 id="course-submodule-delete-title">Are you sure you want to delete this submodule?</h2>
              <p className="branch-delete-copy">
                {courseSubmoduleDeleteTarget.label} will be removed from this module.
              </p>

              <div className="branch-modal-actions">
                <button
                  type="button"
                  className="branch-modal-cancel"
                  onClick={closeCourseSubmoduleDeleteConfirm}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="branch-modal-submit is-danger"
                  onClick={handleCourseSubmoduleDeleteConfirm}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {viewStudentDrawer ? (
          <div
            className="student-drawer-backdrop"
          >
            <aside
              className="student-view-drawer"
              onClick={(event) => event.stopPropagation()}
            >
              {/* Header */}
              <div className="student-view-drawer-header">
                <div>
                  <p className="student-drawer-kicker" style={{ color: '#2563eb' }}>
                    STUDENT DETAILS
                  </p>

                  <h2>
                    {viewStudentDrawer.studentName || 'Student'}
                  </h2>

                  <span className="student-drawer-id">
                    {viewStudentDrawer.studentId || '-'}
                  </span>
                </div>

                <button
                  type="button"
                  className="student-drawer-close"
                  onClick={() => setViewStudentDrawer(null)}
                  aria-label="Close student details"
                >
                  <X size={22} strokeWidth={2} />
                </button>
              </div>

              {/* Body */}
              <div className="student-view-drawer-body">

                {/* Basic Information */}
                <div className="student-detail-section">
                  <h3>Basic Information</h3>

                  <div className="student-detail-grid">

                    <div className="student-detail-item">
                      <span>Student ID</span>
                      <strong>
                        {viewStudentDrawer.studentId || '-'}
                      </strong>
                    </div>

                    <div className="student-detail-item">
                      <span>Student Name</span>
                      <strong>
                        {viewStudentDrawer.studentName || '-'}
                      </strong>
                    </div>

                    <div className="student-detail-item">
                      <span>Email Address</span>
                      <strong>
                        {viewStudentDrawer.emailAddress || '-'}
                      </strong>
                    </div>

                    <div className="student-detail-item">
                      <span>LinkedIn URL</span>
                      <strong>
                        {viewStudentDrawer.linkedInUrl ? (
                          <a
                            href={formatExternalUrl(viewStudentDrawer.linkedInUrl)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {viewStudentDrawer.linkedInUrl}
                          </a>
                        ) : '-'}
                      </strong>
                    </div>

                    <div className="student-detail-item">
                      <span>Mobile Number</span>
                      <strong>
                        {viewStudentDrawer.mobileNumber || '-'}
                      </strong>
                    </div>

                    <div className="student-detail-item">
                      <span>Qualification</span>
                      <strong>
                        {viewStudentDrawer.qualification || '-'}
                      </strong>
                    </div>

                    <div className="student-detail-item">
                      <span>Current Status</span>
                      <strong>
                        {viewStudentDrawer.currentStatus || '-'}
                      </strong>
                    </div>

                  </div>
                </div>

                {/* Contact Information */}
                <div className="student-detail-section">
                  <h3>Contact Information</h3>

                  <div className="student-detail-grid">

                    <div className="student-detail-item">
                      <span>Parent / Spouse Number</span>
                      <strong>
                        {viewStudentDrawer.parentSpouseNumber || '-'}
                      </strong>
                    </div>

                    <div className="student-detail-item">
                      <span>Country</span>
                      <strong>
                        {viewStudentDrawer.country || '-'}
                      </strong>
                    </div>

                    <div className="student-detail-item">
                      <span>State</span>
                      <strong>
                        {viewStudentDrawer.state || '-'}
                      </strong>
                    </div>

                    <div className="student-detail-item">
                      <span>City</span>
                      <strong>
                        {viewStudentDrawer.city || '-'}
                      </strong>
                    </div>

                    <div className="student-detail-item student-detail-full">
                      <span>Address</span>
                      <strong>
                        {viewStudentDrawer.address || '-'}
                      </strong>
                    </div>

                  </div>
                </div>

                {/* Education */}
                <div className="student-detail-section">
                  <h3>Education Details</h3>

                  <div className="student-detail-grid">

                    <div className="student-detail-item">
                      <span>Qualification</span>
                      <strong>
                        {viewStudentDrawer.qualification || '-'}
                      </strong>
                    </div>

                    <div className="student-detail-item">
                      <span>Passed Out Year</span>
                      <strong>
                        {viewStudentDrawer.passedOutYear || '-'}
                      </strong>
                    </div>

                    <div className="student-detail-item">
                      <span>Education</span>
                      <strong>{[viewStudentDrawer.educationLevel, viewStudentDrawer.educationStatus].filter(Boolean).join(' / ') || '-'}</strong>
                    </div>

                    <div className="student-detail-item">
                      <span>Designation</span>
                      <strong>
                        {viewStudentDrawer.designation || '-'}
                      </strong>
                    </div>

                    <div className="student-detail-item">
                      <span>Purpose</span>
                      <strong>{viewStudentDrawer.customPurpose || viewStudentDrawer.purpose || '-'}</strong>
                    </div>

                    <div className="student-detail-item">
                      <span>Company Name</span>
                      <strong>{viewStudentDrawer.companyName || '-'}</strong>
                    </div>

                  </div>
                </div>

                {/* Admission Details */}
                <div className="student-detail-section">
                  <h3>Admission Details</h3>

                  <div className="student-detail-grid">

                    <div className="student-detail-item">
                      <span>Admission Date</span>
                      <strong>
                        {formatStudentDate(
                          viewStudentDrawer.admissionDate
                        )}
                      </strong>
                    </div>

                    <div className="student-detail-item">
                      <span>Source</span>
                      <strong>
                        {viewStudentDrawer.source || '-'}
                      </strong>
                    </div>
                    {/* 
                    <div className="student-detail-item student-detail-full">
                      <span>Other Source</span>
                      <strong>
                        {viewStudentDrawer.sourceOther || '-'}
                      </strong>
                    </div> */}

                    <div className="student-detail-item student-detail-full">
                      <span>Remarks</span>
                      <strong>
                        {viewStudentDrawer.remarks || '-'}
                      </strong>
                    </div>

                  </div>
                </div>

              </div>

              {/* Footer */}
              <div className="student-view-drawer-footer">
                <button
                  type="button"
                  className="button button-solid"
                  onClick={() => {
                    const student = viewStudentDrawer

                    setViewStudentDrawer(null)
                    openEditStudentForm(student)
                  }}
                >
                  Edit Student
                </button>
              </div>

            </aside>
          </div>
        ) : null}

        {/* ── STUDENT VIEW DRAWER ── */}
        {viewStudentDrawer ? (
          <div
            className="student-drawer-overlay"
          >
            <aside
              className="student-view-drawer"
              onClick={(event) => event.stopPropagation()}
            >

              {/* Drawer Header */}
              <div className="student-drawer-header">

                <div className="student-drawer-title-area">
                  <p className="student-drawer-label">STUDENT DETAILS</p>

                  <h2>
                    {viewStudentDrawer.studentName || '-'}
                  </h2>

                  <span className="student-drawer-id">
                    {viewStudentDrawer.studentId || '-'}
                  </span>
                </div>

                <div className="student-drawer-header-actions">

                  <div className="student-drawer-header-action-buttons">
                    <button
                      type="button"
                      className="student-drawer-calendar-btn student-drawer-download-btn"
                      onClick={() => {
                        setAttendanceReportTarget({ mode: 'student', record: viewStudentDrawer })
                        setViewStudentDrawer(null)
                      }}
                    >
                      <Download size={16} strokeWidth={2.2} aria-hidden="true" />
                      Download Attendance
                    </button>

                    <button
                      type="button"
                      className="student-drawer-calendar-btn"
                      onClick={() => {
                        setViewStudentDrawer(null)
                        navigate(`/branch-dashboard/students/${encodeURIComponent(viewStudentDrawer.studentId || viewStudentDrawer.id || '')}/calendar`)
                      }}
                    >
                      <CalendarDays size={16} strokeWidth={2.2} aria-hidden="true" />
                      View Calendar
                    </button>

                    <button
                      type="button"
                      className="student-drawer-edit-btn"
                      onClick={() => {
                        const student = viewStudentDrawer
                        setViewStudentDrawer(null)
                        openEditStudentForm(student)
                      }}
                    >
                      Edit Student
                    </button>
                  </div>

                  <button
                    type="button"
                    className="student-drawer-close"
                    onClick={() => setViewStudentDrawer(null)}
                    aria-label="Close student details"
                  >
                    <X size={22} strokeWidth={2} />
                  </button>

                </div>
              </div>

<div className="student-details-tabs">

  {/* Basic Details */}
  <button
    type="button"
    className={`student-details-tab ${
      studentDetailsTab === 'basic' ? 'active' : ''
    }`}
    onClick={() => setStudentDetailsTab('basic')}
  >
    Basic Details
  </button>

  {/* Education Details */}
  <button
    type="button"
    className={`student-details-tab ${
      studentDetailsTab === 'education' ? 'active' : ''
    }`}
    onClick={() => setStudentDetailsTab('education')}
  >
    Education Details
  </button>

  {/* Course Details */}
  <button
    type="button"
    className={`student-details-tab ${
      studentDetailsTab === 'course' ? 'active' : ''
    }`}
    onClick={() => setStudentDetailsTab('course')}
  >
    Course Details
  </button>

  {/* Payment Details */}
  <button
    type="button"
    className={`student-details-tab ${
      studentDetailsTab === 'payment' ? 'active' : ''
    }`}
    onClick={() => setStudentDetailsTab('payment')}
  >
    Payment Details
  </button>

</div>

              {/* Details Table */}
              <div className="student-drawer-content">

                <div className={`student-details-table ${studentDetailsTab === 'payment' ? 'is-payment-details' : ''}`}>

                  {studentDetailsTab !== 'payment' ? (
                    <div className="student-details-table-head">
                      <div>DETAILS</div>
                      <div>INFORMATION</div>
                    </div>
                  ) : null}
                  
{studentDetailsTab === 'basic' ? (
  <>
    {/* Student ID
    <div className="student-details-row">
      <div className="student-details-label">Student ID</div>
      <div className="student-details-value">
        {viewStudentDrawer.studentId || '-'}
      </div>
    </div> */}

    {/* Student Name */}
    {/* <div className="student-details-row">
      <div className="student-details-label">Student Name</div>
      <div className="student-details-value">
        {viewStudentDrawer.studentName || '-'}
      </div>
    </div> */}

    {/* Email */}
    <div className="student-details-row">
      <div className="student-details-label">Email Address</div>
      <div className="student-details-value">
        {viewStudentDrawer.emailAddress || '-'}
      </div>
    </div>

    {/* Phone */}
    <div className="student-details-row">
      <div className="student-details-label">Phone Number</div>
      <div className="student-details-value">
        {viewStudentDrawer.mobileNumber || '-'}
      </div>
    </div>

    {/* Parent / Spouse */}
    <div className="student-details-row">
      <div className="student-details-label">
        Parent / Spouse Number
      </div>
      <div className="student-details-value">
        {viewStudentDrawer.parentSpouseNumber || '-'}
      </div>
    </div>

    {/* Country */}
    <div className="student-details-row">
      <div className="student-details-label">Country</div>
      <div className="student-details-value">
        {viewStudentDrawer.country || '-'}
      </div>
    </div>

    {/* State */}
    <div className="student-details-row">
      <div className="student-details-label">State</div>
      <div className="student-details-value">
        {viewStudentDrawer.state || '-'}
      </div>
    </div>

    {/* City */}
    <div className="student-details-row">
      <div className="student-details-label">City</div>
      <div className="student-details-value">
        {viewStudentDrawer.city || '-'}
      </div>
    </div>

    {/* Address */}
    <div className="student-details-row">
      <div className="student-details-label">Address</div>
      <div className="student-details-value">
        {viewStudentDrawer.address || '-'}
      </div>
    </div>
  </>
) : studentDetailsTab === 'education' ? (
  <>
    {/* Qualification */}
    <div className="student-details-row">
      <div className="student-details-label">Qualification</div>
      <div className="student-details-value">
        {viewStudentDrawer.qualification || '-'}
      </div>
    </div>

    {/* Passed Out Year */}
    <div className="student-details-row">
      <div className="student-details-label">Passed Out Year</div>
      <div className="student-details-value">
        {viewStudentDrawer.passedOutYear || '-'}
      </div>
    </div>

    {/* Designation */}
    <div className="student-details-row">
      <div className="student-details-label">Designation</div>
      <div className="student-details-value">
        {viewStudentDrawer.designation || '-'}
      </div>
    </div>

    {/* Current Status */}
    <div className="student-details-row">
      <div className="student-details-label">Current Status</div>
      <div className="student-details-value">
        {viewStudentDrawer.currentStatus || '-'}
      </div>
    </div>

    {/* LinkedIn */}
    <div className="student-details-row">
      <div className="student-details-label">LinkedIn URL</div>
      <div className="student-details-value">
        {viewStudentDrawer.linkedInUrl ? (
          <a
            href={formatExternalUrl(viewStudentDrawer.linkedInUrl)}
            target="_blank"
            rel="noreferrer"
          >
            {viewStudentDrawer.linkedInUrl}
          </a>
        ) : (
          '-'
        )}
      </div>
    </div>

    {/* Admission Date */}
    <div className="student-details-row">
      <div className="student-details-label">Admission Date</div>
      <div className="student-details-value">
        {viewStudentDrawer.admissionDate
          ? formatStudentDate(viewStudentDrawer.admissionDate)
          : '-'}
      </div>
    </div>

    {/* Source */}
    <div className="student-details-row">
      <div className="student-details-label">Source</div>
      <div className="student-details-value">
        {viewStudentDrawer.source || '-'}
      </div>
    </div>

    {/* Remarks */}
    <div className="student-details-row">
      <div className="student-details-label">Remarks</div>
      <div className="student-details-value">
        {viewStudentDrawer.remarks || '-'}
      </div>
    </div>
  </>
) : studentDetailsTab === 'course' ? (
  <>
    {/* Batch */}
    <div className="student-details-row">
      <div className="student-details-label">Batch</div>
      <div className="student-details-value">
        {viewStudentDrawer.batchName || viewStudentDrawer.batchId || '-'}
      </div>
    </div>

    {/* Batch Timing */}
    <div className="student-details-row">
      <div className="student-details-label">Batch Timing</div>
      <div className="student-details-value">
        {viewStudentDrawer.batchTiming || '-'}
      </div>
    </div>

    {/* Class Schedule */}
    <div className="student-details-row">
      <div className="student-details-label">Class Schedule</div>
      <div className="student-details-value">
        {viewStudentDrawer.classSchedule || '-'}
      </div>
    </div>

    {/* Course Start Date */}
    <div className="student-details-row">
      <div className="student-details-label">Course Start Date</div>
      <div className="student-details-value">
        {viewStudentDrawer.courseStartDate
          ? formatStudentDate(viewStudentDrawer.courseStartDate)
          : '-'}
      </div>
    </div>

    {/* Course */}
    <div className="student-details-row">
      <div className="student-details-label">Course</div>
      <div className="student-details-value">
        {viewStudentDrawer.courseName || '-'}
      </div>
    </div>

    {/* Course Mode */}
    <div className="student-details-row">
      <div className="student-details-label">Course Mode</div>
      <div className="student-details-value">
        {viewStudentDrawer.courseMode || '-'}
      </div>
    </div>

    {/* Faculty */}
    <div className="student-details-row">
      <div className="student-details-label">Faculty</div>
      <div className="student-details-value">
        {viewStudentDrawer.facultyName || '-'}
      </div>
    </div>

    {/* Course Amount */}
    <div className="student-details-row">
      <div className="student-details-label">Course Amount</div>
      <div className="student-details-value">
        {viewStudentDrawer.courseAmount
          ? `₹${viewStudentDrawer.courseAmount}`
          : '-'}
      </div>
    </div>

    {/* Payment Plan */}
    <div className="student-details-row">
      <div className="student-details-label">Payment Plan</div>
      <div className="student-details-value">
        {viewStudentDrawer.paymentPlan || '-'}
      </div>
    </div>
  </>
) : ( <>

    <div className="student-payment-summary-grid">
      <article className="student-payment-summary-card">
        <span>Total Fee</span>
        <strong>{formatBranchRupees(drawerPaymentSummary?.totalFee || 0)}</strong>
      </article>
      <article className="student-payment-summary-card is-paid">
        <span>Paid Amount</span>
        <strong>{formatBranchRupees(drawerPaymentSummary?.paidAmount || 0)}</strong>
      </article>
      <article className="student-payment-summary-card is-balance">
        <span>Balance</span>
        <strong>{formatBranchRupees(drawerPaymentSummary?.pendingAmount || 0)}</strong>
      </article>
      <article className="student-payment-summary-card is-progress">
        <span>Progress</span>
        <strong>
          {formatBranchPercentage(
            drawerPaymentProgress,
          )}%
        </strong>
        <div className="student-payment-progress-track">
          <span
            style={{
              width: `${drawerPaymentProgress}%`,
            }}
          />
        </div>
      </article>
    </div>

  {/* Installment Schedule */}
{Array.isArray(viewStudentDrawer.installmentSchedule) &&
  viewStudentDrawer.installmentSchedule.length > 0 && (
    <div className="student-installment-schedule">
      
      {/* Heading */}
      <div className="student-installment-schedule-title">
        Installment Schedule
      </div>

      {/* Full Width Table */}
      <div className="student-payment-table-wrapper">
        <table className="student-payment-installment-table">
          <thead>
            <tr>
              <th>Installment</th>
              <th>Amount</th>
              <th>Due Date</th>
              <th>Payment Mode</th>
              <th>Paid Date</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {viewStudentDrawer.installmentSchedule.map((inst, index) => {
              const installmentNumber = Number(inst.installmentNumber || inst.number || index + 1)
              const installmentPayment = drawerPaymentHistory.find((payment) => {
                const paymentInstallmentNumber = Number(
                  payment.installmentNumber || getBranchLedgerInstallmentNumber(payment.payAgainst),
                )
                return paymentInstallmentNumber === installmentNumber
              })
              const installmentStatus = installmentPayment ? 'Paid' : (inst.status || 'Pending')

              return (
              <tr key={`view-inst-${index}`}>
                <td>
                  Installment {installmentNumber}
                </td>

                <td>
                  {formatBranchRupees(inst.amount || 0)}
                </td>

                <td>
                  {inst.dueDate
                    ? new Date(inst.dueDate).toLocaleDateString('en-GB')
                    : '-'}
                </td>

                <td>{installmentPayment?.paymentMode || installmentPayment?.mode || '-'}</td>

                <td>
                  {formatStudentDate(installmentPayment?.dateRaw || inst.paymentDate || inst.paidDate || inst.datePaid || inst.paidOn)}
                </td>

                <td>
                  <span
                    className={`status-badge status-${String(
                      installmentStatus
                    ).toLowerCase()}`}
                  >
                    {installmentStatus}
                  </span>
                </td>
              </tr>
              )
            })}
          </tbody>
        </table>
      </div>

    </div>
  )}

    <div className="student-payment-history-section">
      <div className="student-payment-history-heading">
        <div>
          <h4>Payment History</h4>
          <span>All successful payments recorded for this student</span>
        </div>
      </div>
      <div className="student-payment-table-wrapper">
        <table className="student-payment-installment-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Amount</th>
              <th>Payment Mode</th>
              <th>Transaction Reference</th>
              <th>Installment</th>
              <th>Receipt</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {drawerPaymentHistory.length ? drawerPaymentHistory.map((payment) => (
              <tr key={`drawer-payment-${payment.id}`}>
                <td>{payment.date || formatStudentDate(payment.dateRaw)}</td>
                <td><strong>{formatBranchRupees(payment.amount || 0)}</strong></td>
                <td>{payment.paymentMode || payment.mode || '-'}</td>
                <td>{payment.transactionReference || '-'}</td>
                <td>{payment.installmentNumber ? `${payment.installmentNumber} / ${viewStudentDrawer.installmentSchedule?.length || '-'}` : payment.payAgainst || '-'}</td>
                <td>
                  <button
                    type="button"
                    className="student-receipt-download-button"
                      onClick={() => downloadBranchStudentReceipt(payment, viewStudentDrawer, {
                        branchProfile,
                        branchLocation,
                        branchEmail,
                        branchAdminDisplay,
                      })}
                  >
                    <Download size={14} aria-hidden="true" />
                    Download
                  </button>
                </td>
                <td><span className="student-payment-history-status paid">Paid</span></td>
              </tr>
            )) : (
              <tr><td colSpan="7" className="student-payment-history-empty">No payment history found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  </>
)}
                </div>

              </div>
            </aside>
          </div>
        ) : null}
      


        {/* ── STUDENT FORM MODAL ── */}
        {isStudentFormOpen ? (
          <div className="course-modal-backdrop" role="presentation">
            <form
              ref={studentFormModalRef}
              className="course-modal panel-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="branch-student-form-title"
              onClick={(event) => event.stopPropagation()}
              onSubmit={handleStudentFormSubmit}
              style={{
                maxWidth: 900,
                width: '92%',
                maxHeight: '92vh',
                overflowY: 'auto',
                position: 'relative',
              }}
            >
              {isStudentSaving ? (
                <div className="student-form-saving-overlay" role="status" aria-live="polite">
                  <Loader2 size={24} className="student-form-saving-spinner" aria-hidden="true" />
                  <span>Saving student...</span>
                </div>
              ) : null}
              <div className="course-modal-header">
                <div>
                  <p className="section-kicker">Student Entry</p>
                  <h3 id="branch-student-form-title">
                    {studentFormMode === 'add' ? 'Add Student' : studentFormMode === 'edit' ? 'Edit Student' : 'View Student'}
                  </h3>
                </div>
                <span className="detail-badge">
                  {studentFormMode === 'view' ? 'Read-only' : 'Required fields marked *'}
                </span>
              </div>

              {admissionOnlyMode && !hasStudentCreationSetup ? (
                <div className="course-validation-note course-validation-error" role="alert">
                  <span>This branch needs an active course, assigned faculty, and an available batch before this admission can be completed. Set up the missing branch items or choose an available batch below.</span>
                </div>
              ) : null}

              <div className={`student-stepper ${studentFormMode === 'view' ? 'is-view-mode' : ''}`.trim()}>
                {[
                  { step: 1, title: 'Personal & Education' },
                  { step: 2, title: 'Admission Details & Review' },
                  { step: 3, title: 'Course & Payment Plan' },
                ].map((item) => {
                  const isActive = studentFormStep === item.step
                  const isDone = studentFormStep > item.step
                  const content = (
                    <>
                      <span>{String(item.step).padStart(2, '0')}</span>
                      <div className="student-stepper-copy">
                        <strong>{item.title}</strong>
                      </div>
                    </>
                  )

                  return (
                    <button
                      key={item.step}
                      type="button"
                      className={`student-stepper-item ${isActive ? 'active' : ''} ${isDone ? 'done' : ''} ${studentFormMode !== 'view' && item.step > studentFormMaxUnlockedStep ? 'is-locked' : ''}`.trim()}
                      aria-current={isActive ? 'step' : undefined}
                      aria-disabled={studentFormMode !== 'view' && item.step > studentFormMaxUnlockedStep}
                      onClick={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        handleStudentStepJump(item.step)
                      }}
                    >
                      {content}
                    </button>
                  )
                })}
              </div>

             <div className="student-step-panel">

  {/* =====================================================
      STEP 1 — PERSONAL & EDUCATION
  ====================================================== */}
  {studentFormStep === 1 && (
    <div className="student-step-section">
      <div className="course-form-grid student-form-grid-tight">

        <Field
          label="Student ID"
          required
          error={
            shouldShowStudentError('studentIdSuffix')
              ? studentFormValidationErrors.studentIdSuffix
              : ''
          }
        >
          <div className="student-id-input-group">
            <span className="student-id-prefix" aria-hidden="true">
              {getBranchEntityPrefix(branchProfile?.branchId || branchData?.branchId, 'STU')}
            </span>

            <input
              type="text"
              inputMode="numeric"
              placeholder="001"
              value={studentForm.studentIdSuffix || ''}
              onChange={(e) =>
                handleStudentIdSuffixChange(e.target.value)
              }
              onBlur={handleStudentIdSuffixBlur}
              readOnly
              aria-readonly="true"
            />
          </div>
        </Field>

        <Field
          label="Student Name"
          required
          error={
            shouldShowStudentError('studentName')
              ? studentFormValidationErrors.studentName
              : ''
          }
        >
          <input
            type="text"
            placeholder="Enter student name"
            value={studentForm.studentName}
            onChange={(e) =>
              updateStudentField(
                'studentName',
                e.target.value.replace(/[^A-Za-z ]/g, '')
              )
            }
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                studentName: true,
              }))
            }
            disabled={studentFormMode === 'view'}
          />
        </Field>

        <Field label="Parent Name">
          <input
            type="text"
            placeholder="Enter parent name"
            value={studentForm.parentName}
            onChange={(e) => updateStudentField('parentName', e.target.value)}
            disabled={studentFormMode === 'view'}
          />
        </Field>

        <Field
          label="Email Address"
          required
          error={
            shouldShowStudentError('emailAddress')
              ? studentFormValidationErrors.emailAddress
              : ''
          }
        >
          <input
            type="email"
            placeholder="Enter email address"
            value={studentForm.emailAddress}
            onChange={(e) => {
              updateStudentField('emailAddress', e.target.value)
              setStudentFormTouched((c) => ({
                ...c,
                emailAddress: true,
              }))
            }}
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                emailAddress: true,
              }))
            }
            disabled={studentFormMode === 'view'}
          />
        </Field>

        <Field
          label="Mobile Number"
          required
          error={studentMobileFieldError}
        >
          <input
            type="text"
            inputMode="numeric"
            placeholder="10 digit mobile number"
            value={studentForm.mobileNumber}
            onChange={(e) => {
              updateStudentField(
                'mobileNumber',
                e.target.value.replace(/\D/g, '').slice(0, 10)
              )
              setStudentFormTouched((c) => ({
                ...c,
                mobileNumber: true,
              }))
            }}
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                mobileNumber: true,
              }))
            }
            disabled={studentFormMode === 'view'}
          />
        </Field>

        <Field
          label="Parent / Spouse Number"
          required
          error={studentParentNumberFieldError}
        >
          <input
            type="text"
            inputMode="numeric"
            placeholder="10 digit number"
            value={studentForm.parentSpouseNumber}
            onChange={(e) => {
              updateStudentField(
                'parentSpouseNumber',
                e.target.value.replace(/\D/g, '').slice(0, 10)
              )
              setStudentFormTouched((current) => ({
                ...current,
                parentSpouseNumber: true,
              }))
            }}
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                parentSpouseNumber: true,
              }))
            }
            disabled={studentFormMode === 'view'}
          />
        </Field>

        <Field
          label="Country"
          required
          error={
            shouldShowStudentError('country')
              ? studentFormValidationErrors.country
              : ''
          }
        >
          <select
            value={studentForm.countryCode}
            onChange={(e) => {
              const code = e.target.value;
              const name =
                stuCountryOptions.find((c) => c.iso2 === code)?.name || '';

              setStudentForm((c) => ({
                ...c,
                countryCode: code,
                country: name,
                stateCode: '',
                state: '',
                city: '',
              }));
            }}
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                country: true,
              }))
            }
            disabled={studentFormMode === 'view'}
          >
            <option value="" disabled>
              Select Country
            </option>

            {stuCountryOptions.map((c) => (
              <option key={c.iso2} value={c.iso2}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="State"
          required
          error={
            shouldShowStudentError('state')
              ? studentFormValidationErrors.state
              : ''
          }
        >
          <select
            value={studentForm.stateCode}
            onChange={(e) => {
              const code = e.target.value;
              const name =
                stuStateOptions.find((s) => s.iso2 === code)?.name || '';

              setStudentForm((c) => ({
                ...c,
                stateCode: code,
                state: name,
                city: '',
              }));
            }}
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                state: true,
              }))
            }
            disabled={
              studentFormMode === 'view' ||
              !studentForm.countryCode
            }
          >
            <option value="" disabled>
              Select State
            </option>

            {stuStateOptions.map((s) => (
              <option key={s.iso2} value={s.iso2}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="City"
          required
          error={
            shouldShowStudentError('city')
              ? studentFormValidationErrors.city
              : ''
          }
        >
          <select
            value={studentForm.city}
            onChange={(e) =>
              updateStudentField('city', e.target.value)
            }
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                city: true,
              }))
            }
            disabled={
              studentFormMode === 'view' ||
              !studentForm.stateCode
            }
          >
            <option value="" disabled>
              Select City
            </option>

            {stuCityOptions.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Address"
          required
          error={
            shouldShowStudentError('address')
              ? studentFormValidationErrors.address
              : ''
          }
        >
          <input
            type="text"
            placeholder="Enter full address"
            value={studentForm.address}
            onChange={(e) =>
              updateStudentField('address', e.target.value)
            }
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                address: true,
              }))
            }
            disabled={studentFormMode === 'view'}
          />
        </Field>

        <Field
          label="Qualification"
          required
          error={
            shouldShowStudentError('qualification')
              ? studentFormValidationErrors.qualification
              : ''
          }
        >
          <input
            type="text"
            placeholder="Enter qualification"
            value={studentForm.qualification}
            onChange={(e) =>
              updateStudentField('qualification', e.target.value)
            }
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                qualification: true,
              }))
            }
            disabled={studentFormMode === 'view'}
          />
        </Field>

        {studentForm.currentStatus === 'College Student' && (
        <>
        <Field
          label="Education Level"
          required
          error={shouldShowStudentError('educationLevel') ? studentFormValidationErrors.educationLevel : ''}
        >
          <select value={studentForm.educationLevel} onChange={(e) => updateStudentField('educationLevel', e.target.value)} disabled={studentFormMode === 'view'}>
            <option value="">Select Education Level</option>
            <option value="UG">UG</option>
            <option value="PG">PG</option>
          </select>
        </Field>
        <Field
          label="Education Status"
          required
          error={shouldShowStudentError('educationStatus') ? studentFormValidationErrors.educationStatus : ''}
        >
          <select value={studentForm.educationStatus} onChange={(e) => setStudentForm((c) => ({ ...c, educationStatus: e.target.value, passedOutYear: e.target.value === 'Passed Out' ? c.passedOutYear : '', passedOutYearCustom: e.target.value === 'Passed Out' ? c.passedOutYearCustom : '' }))} disabled={studentFormMode === 'view'}>
            <option value="">Select Education Status</option>
            <option value="Currently Pursuing">Currently Pursuing</option>
            <option value="Passed Out">Passed Out</option>
          </select>
        </Field>
        <Field
          label="Passed Out Year"
          required={studentForm.educationStatus === 'Passed Out'}
          error={
            shouldShowStudentError('passedOutYear')
              ? studentFormValidationErrors.passedOutYear
              : ''
          }
        >
          <select
            value={studentForm.passedOutYear}
            onChange={(e) =>
              updateStudentField('passedOutYear', e.target.value)
            }
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                passedOutYear: true,
              }))
            }
            disabled={studentFormMode === 'view'}
          >
            <option value="" disabled>
              Select Year
            </option>

            {PASSED_OUT_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}

            <option value="Custom">Custom</option>
          </select>
        </Field>

        {studentForm.educationStatus === 'Passed Out' && studentForm.passedOutYear === 'Custom' && (
          <Field
            label="Specify Year"
            required
            error={
              shouldShowStudentError('passedOutYearCustom')
                ? studentFormValidationErrors.passedOutYearCustom
                : ''
            }
          >
            <input
              type="text"
              placeholder="Enter year"
              value={studentForm.passedOutYearCustom}
              onChange={(e) =>
                updateStudentField(
                  'passedOutYearCustom',
                  e.target.value
                )
              }
              onBlur={() =>
                setStudentFormTouched((c) => ({
                  ...c,
                  passedOutYearCustom: true,
                }))
              }
              disabled={studentFormMode === 'view'}
            />
          </Field>
        )}
        </>
        )}

      </div>
    </div>
  )}


  {/* =====================================================
      STEP 2 — ADMISSION DETAILS & REVIEW
  ====================================================== */}
  {studentFormStep === 2 && (
    <div className="student-step-section">
      <div className="course-form-grid student-form-grid-tight">

        <Field label="LinkedIn URL">
          <input
            type="text"
            inputMode="url"
            placeholder="https://www.linkedin.com/in/your-profile"
            value={studentForm.linkedInUrl}
            onChange={(e) =>
              updateStudentField('linkedInUrl', e.target.value)
            }
            disabled={studentFormMode === 'view'}
          />
        </Field>

        <Field
          label="Current Status"
          required
          error={
            shouldShowStudentError('currentStatus')
              ? studentFormValidationErrors.currentStatus
              : ''
          }
        >
          <select
            value={studentForm.currentStatus}
            onChange={(e) => {
              const val = e.target.value;

              setStudentForm((c) => ({
                ...c,
                currentStatus: val,
                customCurrentStatus: val === 'Custom' ? c.customCurrentStatus : '',
                educationLevel: val !== 'School' ? c.educationLevel : '',
                educationStatus: val !== 'School' ? c.educationStatus : '',
                passedOutYear: val !== 'School' ? c.passedOutYear : '',
                passedOutYearCustom: val !== 'School' ? c.passedOutYearCustom : '',
                designation: val === 'Employee' ? c.designation : '',
                companyName: val === 'Employee' ? c.companyName : '',
              }));
              setStudentFormTouched((current) => ({
                ...current,
                currentStatus: false,
                educationLevel: false,
                educationStatus: false,
                passedOutYear: false,
                passedOutYearCustom: false,
              }));
            }}
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                currentStatus: true,
              }))
            }
            disabled={studentFormMode === 'view'}
          >
            <option value="" disabled>
              Select Status
            </option>
            <option value="House Holder">House Holder</option>
            <option value="College Student">College Student</option>
            <option value="Fresher">Fresher</option>
            <option value="School">School</option>
            <option value="Business">Business</option>
            <option value="Employee">Employee</option>
            <option value="Other">Other</option>
            <option value="Custom">Custom</option>
          </select>
        </Field>

        {studentForm.currentStatus && studentForm.currentStatus !== 'School' && (
          <>
            {studentForm.currentStatus === 'College Student' ? <Field label="Education Level" required error={shouldShowStudentError('educationLevel') ? studentFormValidationErrors.educationLevel : ''}>
              <select value={studentForm.educationLevel} onChange={(e) => updateStudentField('educationLevel', e.target.value)} onBlur={() => setStudentFormTouched((current) => ({ ...current, educationLevel: true }))} disabled={studentFormMode === 'view'}>
                <option value="">Select Education Level</option>
                <option value="UG">UG</option>
                <option value="PG">PG</option>
              </select>
            </Field> : null}
            {studentForm.currentStatus === 'College Student' ? <Field label="Education Status" required error={shouldShowStudentError('educationStatus') ? studentFormValidationErrors.educationStatus : ''}>
              <select value={studentForm.educationStatus} onChange={(e) => setStudentForm((current) => ({ ...current, educationStatus: e.target.value, passedOutYear: e.target.value === 'Passed Out' ? current.passedOutYear : '' }))} onBlur={() => setStudentFormTouched((current) => ({ ...current, educationStatus: true }))} disabled={studentFormMode === 'view'}>
                <option value="">Select Education Status</option>
                <option value="Currently Pursuing">Currently Pursuing</option>
                <option value="Passed Out">Passed Out</option>
              </select>
            </Field> : null}
            {(studentForm.currentStatus !== 'College Student' || studentForm.educationStatus === 'Passed Out') && (
              <Field label="Passed Out Year" required={studentForm.currentStatus === 'Fresher' || studentForm.educationStatus === 'Passed Out'} error={shouldShowStudentError('passedOutYear') ? studentFormValidationErrors.passedOutYear : ''}>
                <select value={studentForm.passedOutYear} onChange={(e) => updateStudentField('passedOutYear', e.target.value)} disabled={studentFormMode === 'view'}>
                  <option value="">Select Year</option>
                  {PASSED_OUT_YEARS.map((year) => <option key={year} value={year}>{year}</option>)}
                </select>
              </Field>
            )}
          </>
        )}

        {studentForm.currentStatus === 'Custom' && (
          <Field label="Custom Current Status" required error={shouldShowStudentError('customCurrentStatus') ? studentFormValidationErrors.customCurrentStatus : ''}>
            <input type="text" placeholder="Enter current status" value={studentForm.customCurrentStatus} onChange={(e) => updateStudentField('customCurrentStatus', e.target.value)} disabled={studentFormMode === 'view'} />
          </Field>
        )}

        <Field label="Purpose" error={shouldShowStudentError('purpose') ? studentFormValidationErrors.purpose : ''}>
          <select value={studentForm.purpose} onChange={(e) => setStudentForm((c) => ({ ...c, purpose: e.target.value, customPurpose: e.target.value === 'Custom' ? c.customPurpose : '' }))} disabled={studentFormMode === 'view'}>
            <option value="">Select Purpose</option>
            <option value="Project">Project</option>
            <option value="Internship">Internship</option>
            <option value="Learning">Learning</option>
            <option value="Job / Placement">Job / Placement</option>
            <option value="Up Skilling">Up Skilling</option>
            <option value="Career Change">Career Change</option>
            <option value="Certification">Certification</option>
            <option value="Custom">Custom</option>
          </select>
        </Field>

        {studentForm.purpose === 'Custom' && (
          <Field label="Custom Purpose" required error={shouldShowStudentError('customPurpose') ? studentFormValidationErrors.customPurpose : ''}>
            <input type="text" placeholder="Enter purpose" value={studentForm.customPurpose} onChange={(e) => updateStudentField('customPurpose', e.target.value)} disabled={studentFormMode === 'view'} />
          </Field>
        )}

        <Field
          label="Designation"
          required={studentForm.currentStatus === 'Employee'}
          error={
            shouldShowStudentError('designation')
              ? studentFormValidationErrors.designation
              : ''
          }
        >
          <input
            type="text"
            placeholder={
              studentForm.currentStatus === 'Employee'
                ? 'Enter designation'
                : 'Select Employee first'
            }
            value={studentForm.designation}
            onChange={(e) =>
              updateStudentField('designation', e.target.value)
            }
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                designation: true,
              }))
            }
            disabled={
              studentFormMode === 'view' ||
              studentForm.currentStatus !== 'Employee'
            }
          />
        </Field>

        {studentForm.currentStatus === 'Employee' && (
          <Field label="Company Name" required error={shouldShowStudentError('companyName') ? studentFormValidationErrors.companyName : ''}>
            <input type="text" placeholder="Enter company name" value={studentForm.companyName} onChange={(e) => updateStudentField('companyName', e.target.value)} disabled={studentFormMode === 'view'} />
          </Field>
        )}

        <Field
          label="How did you know about our Institute?"
          required
          error={
            shouldShowStudentError('source')
              ? studentFormValidationErrors.source
              : ''
          }
        >
          <select
            value={studentForm.source}
            onChange={(e) =>
              updateStudentField('source', e.target.value)
            }
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                source: true,
              }))
            }
            disabled={studentFormMode === 'view'}
          >
            <option value="" disabled>
              Select Source
            </option>
            <option value="Sulekha">Sulekha</option>
            <option value="Justdial">Justdial</option>
            <option value="Website">Website</option>
            <option value="Poster">Poster</option>
            <option value="Others">Others</option>
          </select>
        </Field>

        {studentForm.source === 'Others' && (
          <Field
            label="Please Specify"
            required
            error={
              shouldShowStudentError('sourceOther')
                ? studentFormValidationErrors.sourceOther
                : ''
            }
          >
            <input
              type="text"
              placeholder="How did you hear about us?"
              value={studentForm.sourceOther}
              onChange={(e) =>
                updateStudentField('sourceOther', e.target.value)
              }
              onBlur={() =>
                setStudentFormTouched((c) => ({
                  ...c,
                  sourceOther: true,
                }))
              }
              disabled={studentFormMode === 'view'}
            />
          </Field>
        )}

        <Field label="Remarks">
          <input
            type="text"
            placeholder="Optional remarks"
            value={studentForm.remarks}
            onChange={(e) =>
              updateStudentField('remarks', e.target.value)
            }
            disabled={studentFormMode === 'view'}
          />
        </Field>

        <Field
          label="Admission Date"
          required
          error={
            shouldShowStudentError('admissionDate')
              ? studentFormValidationErrors.admissionDate
              : ''
          }
        >
          <input
            type="date"
            value={studentForm.admissionDate}
            onChange={(e) =>
              updateStudentField('admissionDate', e.target.value)
            }
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                admissionDate: true,
              }))
            }
            disabled={studentFormMode === 'view'}
          />
        </Field>

      </div>
    </div>
  )}


  {/* =====================================================
      STEP 3 — COURSE & PAYMENT PLAN
  ====================================================== */}
  {studentFormStep === 3 && (
    <div className="student-step-section">

      {studentSelectedCourseIds.length > 0 ? (
        <div className="student-course-selection-summary" aria-label="Selected courses">
          <div className="student-course-selection-heading">
            <strong>{studentSelectedCourseIds.length} course{studentSelectedCourseIds.length === 1 ? '' : 's'} selected</strong>
            <span>Select a course to edit its details below.</span>
          </div>
          <div className="student-course-selection-tabs">
            {studentSelectedCourseIds.map((courseId, index) => {
              const course = studentCourseOptions.find((item) => String(item.id) === String(courseId))
              return (
                <button
                  key={courseId}
                  type="button"
                  className={String(studentForm.courseId) === String(courseId) ? 'is-active' : ''}
                  onClick={() => handleStudentCourseChange(courseId)}
                >
                  <span>{index + 1}. {course?.name || courseId}</span>
                  {studentFormMode !== 'view' && <X size={14} onClick={(event) => {
                    event.stopPropagation()
                    setStudentSelectedCourseIds((current) => current.filter((id) => id !== courseId))
                    setStudentCourseDrafts((current) => { const next = { ...current }; delete next[courseId]; return next })
                    setStudentCombinedPaymentPlanId('')
                    setStudentCombinedPaymentPlan('')
                    if (String(studentForm.courseId) === String(courseId)) setStudentForm((current) => ({ ...current, courseId: '', courseName: '' }))
                  }} />}
                </button>
              )
            })}
          </div>
          {studentSelectedCourseIds.length >= 2 ? (
            <div className="student-course-arrangement-controls">
              <label>
                <span>Course Arrangement *</span>
                <select value={studentArrangementType} onChange={(event) => setStudentArrangementType(event.target.value)} disabled={studentFormMode === 'view'}>
                  <option value="">Select Arrangement</option>
                  <option value="PARALLEL">Parallel</option>
                  <option value="SEQUENTIAL">Sequential</option>
                </select>
              </label>
              {studentArrangementType === 'SEQUENTIAL' ? (
                <label>
                  <span>First Course *</span>
                  <select value={studentFirstCourseId} onChange={(event) => { setStudentFirstCourseId(event.target.value); handleStudentCourseChange(event.target.value) }} disabled={studentFormMode === 'view'}>
                    <option value="">Select First Course</option>
                    {studentSelectedCourseIds.map((courseId) => {
                      const course = studentCourseOptions.find((item) => String(item.id) === String(courseId))
                      return <option key={courseId} value={courseId}>{course?.name || courseId}</option>
                    })}
                  </select>
                </label>
              ) : null}
              {['PARALLEL', 'SEQUENTIAL'].includes(studentArrangementType) ? (
                <>
                  <label>
                    <span>Discount Type</span>
                    <select value={studentCommonDiscount.type} onChange={(event) => setStudentCommonDiscount((current) => ({ ...current, type: event.target.value }))} disabled={studentFormMode === 'view'}>
                      {DISCOUNT_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                    </select>
                  </label>
                  <label>
                    <span>Discount Value ({studentCommonDiscount.type === 'PERCENTAGE' ? '%' : '₹'})</span>
                    <input type="number" min="0" max={studentCommonDiscount.type === 'PERCENTAGE' ? 100 : undefined} step="0.01" value={studentCommonDiscount.value} onChange={(event) => setStudentCommonDiscount((current) => ({ ...current, value: event.target.value }))} placeholder="Common discount for selected courses" disabled={studentFormMode === 'view'} />
                    <small>Split equally across {studentSelectedCourseIds.length} selected courses.</small>
                  </label>
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {renderStudentCourseSearchField()}
      {studentSelectedCourseIds.length <= 1 ? (
      <div className="course-form-grid student-form-grid-tight">

        <Field
          label="Select Batch"
          className="student-course-step-batch"
          required
          error={
            shouldShowStudentError('batchId')
              ? studentFormValidationErrors.batchId
              : ''
          }
        >
          <div
            ref={studentBatchDropdownRef}
            className={`student-batch-dropdown ${isStudentBatchDropdownOpen ? 'is-open' : ''}`.trim()}
          >
            <button
              type="button"
              className="student-batch-dropdown-trigger"
              onMouseDown={(event) => {
                // Keep the first click from blurring the trigger before the menu opens.
                event.preventDefault()
                setIsStudentBatchDropdownOpen((current) => !current)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  setIsStudentBatchDropdownOpen((current) => !current)
                }
              }}
              onBlur={() => setStudentFormTouched((c) => ({ ...c, batchId: true }))}
              disabled={studentFormMode === 'view' || !studentForm.courseId || !studentForm.classSchedule || !studentForm.courseMode || !hasSelectableStudentBatchOption}
              aria-expanded={isStudentBatchDropdownOpen}
              aria-haspopup="listbox"
            >
              <span>
                {selectedStudentBatchOption
                  ? [selectedStudentBatchOption.batchName, selectedStudentBatchOption.batchTiming]
                    .filter(Boolean)
                    .join(' - ')
                  : (
                  studentForm.courseId
                    ? (!studentForm.classSchedule || !studentForm.courseMode
                      ? 'Select Class Schedule and Course Mode'
                      : (hasSelectableStudentBatchOption ? 'Select Batch' : 'No matching batches'))
                    : 'Select Course first'
                  )}
              </span>
              <ChevronDown size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>

            {isStudentBatchDropdownOpen ? (
              <div className="student-batch-dropdown-menu" role="listbox" aria-label="Select batch">
                <button type="button" role="option" aria-selected={!selectedStudentBatchOption} disabled>
                  Select Batch
                </button>
                {selectedStudentCourseBatchOptions.map((batch) => (
                  <button
                    key={batch.selectionKey}
                    type="button"
                    role="option"
                    aria-selected={selectedStudentBatchOption?.selectionKey === batch.selectionKey}
                    disabled={!batch.isSelectable}
                    onClick={() => {
                      handleStudentBatchChange(batch.selectionKey)
                      setIsStudentBatchDropdownOpen(false)
                    }}
                  >
                    {batch.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          {selectedStudentBatchOption ? (
            <small className={`student-batch-seat-note ${(
              selectedStudentBatchOption.isFull
            ) ? 'is-full' : ''}`.trim()}>
              {selectedStudentBatchOption.isFull
                ? 'No seats available for this batch.'
                : `${selectedStudentBatchOption.availableSeats} seat${selectedStudentBatchOption.availableSeats === 1 ? '' : 's'} left out of ${selectedStudentBatchOption.totalSeats}`}
            </small>
          ) : null}
        </Field>

        <Field
          label="Batch Timing"
          className="student-course-step-timing"
          required
          error={
            shouldShowStudentError('batchTiming')
              ? studentFormValidationErrors.batchTiming
              : ''
          }
        >
          <input
            type="text"
            value={selectedStudentBatchOption?.batchTiming || studentForm.batchTiming || ''}
            readOnly
            placeholder={
              studentForm.courseId
                ? 'Select batch to auto-fill timing'
                : 'Select course first'
            }
          />
        </Field>

        <Field
          label="Class Schedule"
          className="student-course-step-schedule"
          required
          error={
            shouldShowStudentError('classSchedule')
              ? studentFormValidationErrors.classSchedule
              : ''
          }
        >
          <select
            value={studentForm.classSchedule || ''}
            onChange={(e) =>
              updateStudentField('classSchedule', e.target.value)
            }
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                classSchedule: true,
              }))
            }
            disabled={studentFormMode === 'view'}
          >
            <option value="">Select Class Schedule</option>
            <option value="Weekday">Weekday</option>
            <option value="Weekend">Weekend</option>
          </select>
        </Field>

        <Field
          label="Course Start Date"
          className="student-course-step-start-date"
          required
          error={
            shouldShowStudentError('courseStartDate')
              ? studentFormValidationErrors.courseStartDate
              : ''
          }
        >
          <input
            type="date"
            value={studentForm.courseStartDate || ''}
            onChange={(e) =>
              updateStudentField('courseStartDate', e.target.value)
            }
            onBlur={() =>
              setStudentFormTouched((c) => ({
                ...c,
                courseStartDate: true,
              }))
            }
            disabled={studentFormMode === 'view'}
          />
        </Field>

        <Field
          label="Course End Date"
          className="student-course-step-end-date"
        >
          <input type="date" value={studentForm.courseEndDate || ''} readOnly placeholder="Select batch first" />
        </Field>

        <Field
          label="Total Course Amount"
          className="student-course-step-amount"
          required
          error={
            shouldShowStudentError('courseAmount')
              ? studentFormValidationErrors.courseAmount
              : ''
          }
        >
          <input
            type="text"
            value={selectedStudentCourseAmount}
            readOnly
            placeholder={
              studentForm.courseId
                ? 'Auto-filled from selected course'
                : 'Select course first'
            }
          />
        </Field>

        {admissionOnlyMode ? (
          <Field
            label="Lead Payment Amount"
            className="student-course-step-lead-payment"
            hint={leadPaymentCreditAmount > 0
              ? 'Applied as a payment credit to the student balance during admission.'
              : `Lead payment status: ${String(admissionLead?.paymentStatus || 'Not Paid').replaceAll('_', ' ')}. No payment credit will be applied.`}
          >
            <input
              type="text"
              value={admissionLead?.paymentAmount === null || admissionLead?.paymentAmount === undefined || admissionLead?.paymentAmount === ''
                ? '—'
                : formatBranchRupees(admissionLead.paymentAmount)}
              readOnly
            />
          </Field>
        ) : null}

       <Field
         label="Course Mode"
         className="student-course-step-mode"
         required
         error={
           shouldShowStudentError('courseMode')
             ? studentFormValidationErrors.courseMode
             : ''
         }
       >
         <select
           value={studentForm.courseMode || ''}
           onChange={(e) => {
             updateStudentField('courseMode', e.target.value)
             setStudentFormTouched((current) => ({
               ...current,
               courseMode: true,
             }))
           }}
           disabled={studentFormMode === 'view' || getAllowedCourseModes(selectedStudentCourse?.mode).length === 1}
         >
           <option value="">Select Course Mode</option>
           {getAllowedCourseModes(selectedStudentCourse?.mode).map((mode) => (
             <option key={mode} value={mode === 'ONLINE' ? 'Online' : 'Offline'}>{mode === 'ONLINE' ? 'Online' : 'Offline'}</option>
           ))}
         </select>
       </Field>

       <Field
         label="Payment Plan"
         className="student-course-step-payment"
         required
         error={
           shouldShowStudentError('paymentPlanId')
             ? studentFormValidationErrors.paymentPlanId
             : ''
         }
       >
  <select
    value={studentForm.paymentPlanId || ''}
    onChange={(e) => {
      const planId = e.target.value

      const selectedPlan =
        selectedStudentCoursePaymentPlans.find(
          (plan) => String(plan.id) === String(planId)
        ) || null

      setStudentForm((current) => ({
        ...current,
        paymentPlanId: planId,
        paymentPlan: selectedPlan?.templateName || '',
      }))
    }}
    disabled={
      studentFormMode === 'view' ||
      !studentForm.courseId ||
      !selectedStudentCoursePaymentPlans.length
    }
  >
    <option value="">Select Payment Plan</option>

    {selectedStudentCoursePaymentPlans.map((plan) => (
      <option key={plan.id} value={plan.id}>
        {plan.templateName}
      </option>
    ))}

    {studentForm.courseId &&
      !selectedStudentCoursePaymentPlans.length && (
        <option value="" disabled>
          No payment plans configured for this course
        </option>
      )}
  </select>
</Field>

        <Field label="Discount Type" className="student-course-step-discount">
          <select value={studentForm.discountType || 'FIXED'} onChange={(e) => updateStudentField('discountType', e.target.value)} disabled={studentFormMode === 'view'}>
            {DISCOUNT_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
        </Field>
        <Field
          className="student-course-step-discount-value"
          label={`Discount Value (${studentForm.discountType === 'PERCENTAGE' ? '%' : '₹'})`}
          hint="Optional student discount"
          error={shouldShowStudentError('studentDiscountAmount') ? studentFormValidationErrors.studentDiscountAmount : ''}
        >
          <input type="number" min="0" max={studentForm.discountType === 'PERCENTAGE' ? 100 : undefined} value={studentForm.discountValue || ''} onChange={(e) => updateStudentField('discountValue', e.target.value)} onBlur={() => setStudentFormTouched((current) => ({ ...current, studentDiscountAmount: true }))} placeholder="Optional discount value" disabled={studentFormMode === 'view'} />
        </Field>
        <Field className="student-course-step-final-amount" label="Final Course Amount">
          <input type="text" value={formatBranchRupees(selectedStudentFinalAmount)} readOnly />
        </Field>
        <div className="student-course-discount-summary">
          <span>Total Course Amount <strong>{formatBranchRupees(selectedStudentDiscountSummary.totalCourseAmount)}</strong></span>
          <span>Discount Amount <strong>{formatBranchRupees(selectedStudentDiscountSummary.discountAmount)}</strong></span>
          {admissionOnlyMode && leadPaymentCreditAmount > 0 ? <span>Lead Payment Credit <strong>−{formatBranchRupees(leadPaymentCreditAmount)}</strong></span> : null}
          {admissionOnlyMode ? <span>Balance Due <strong>{formatBranchRupees(selectedStudentFinalAmount)}</strong></span> : null}
          {selectedStudentDiscountSummary.error ? <small className="field-error">{selectedStudentDiscountSummary.error}</small> : null}
        </div>

      </div>
      ) : null}
      {studentSelectedCourseIds.length >= 2 ? (
        <div className="student-course-cards">
          {(studentArrangementType === 'SEQUENTIAL' && studentFirstCourseId
            ? [studentFirstCourseId, ...studentSelectedCourseIds.filter((id) => String(id) !== String(studentFirstCourseId))]
            : studentSelectedCourseIds).map((courseId, index) => {
            const draft = getStudentCourseDraft(courseId)
            const course = studentCourseOptions.find((item) => String(item.id) === String(courseId))
            const isSequentialPending = studentArrangementType === 'SEQUENTIAL'
              && String(courseId) !== String(studentFirstCourseId)
              && String(draft.status || 'PENDING').toUpperCase() !== 'ACTIVE'
            const batchOptions = getStudentCourseBatchOptions(draft)
            const selectedBatch = batchOptions.find((batch) => String(batch.batchId) === String(draft.batchId))
            const courseScheduleOptions = [...new Set(branchBatchGroups
              .filter((group) => String(group?.courseId || group?.branchCourseId || '').trim() === String(courseId))
              .flatMap((group) => (Array.isArray(group?.batches) ? group.batches : []))
              .map((batch) => String(batch?.weekType || '').trim().toUpperCase())
              .filter((weekType) => weekType === 'WEEKDAY' || weekType === 'WEEKEND'))]
            const calculatedCourseEndDate = calculateBatchCourseEndDate(
              draft.courseStartDate,
              String(selectedBatch?.weekType || draft.classSchedule || '').trim().toUpperCase(),
              String(selectedBatch?.mode || draft.courseMode || '').trim().toUpperCase(),
              course?.hours || course?.duration,
              selectedBatch,
              instituteLeaves,
            ) || selectedBatch?.courseEndDate || draft.courseEndDate || ''
            return (
              <section className={`student-course-card ${isSequentialPending ? 'is-pending' : ''}`.trim()} key={courseId}>
                <div className="student-course-card-heading">
                  <div><span>Course {index + 1}</span><h4>{course?.name || draft.courseName || courseId}</h4></div>
                  <strong>{isSequentialPending ? 'Upcoming' : 'Active'}</strong>
                </div>
                {isSequentialPending ? (
                  <>
                    <p className="student-course-card-pending-copy">Upcoming course. Select its schedule, mode, batch, and start date after the first course is completed.</p>
                    {(() => { const summary = getAllocatedStudentDiscount(courseId, draft, studentSelectedCourseIds, studentArrangementType, studentCommonDiscount, course?.amount || 0); const sharePercent = studentCommonDiscount.type === 'PERCENTAGE' ? ` (${(Number(studentCommonDiscount.value || 0) / studentSelectedCourseIds.length).toFixed(2)}%)` : ''; return <div className="student-course-discount-summary student-course-pending-discount-summary"><span>Course Amount <strong>{formatBranchRupees(summary.totalCourseAmount)}</strong></span><span>Discount Share <strong>{formatBranchRupees(summary.discountAmount)}{sharePercent}</strong></span><span>Final Course Amount <strong>{formatBranchRupees(summary.finalCourseAmount)}</strong></span></div> })()}
                  </>
                ) : <div className="student-course-card-grid">
                  <Field label="Class Schedule" required>
                    <select value={draft.classSchedule || ''} onChange={(event) => { updateStudentCourseDraft(courseId, 'classSchedule', event.target.value); updateStudentCourseDraft(courseId, 'batchId', ''); updateStudentCourseDraft(courseId, 'batchName', ''); updateStudentCourseDraft(courseId, 'batchTiming', ''); updateStudentCourseDraft(courseId, 'courseEndDate', '') }} disabled={studentFormMode === 'view'}>
                      <option value="">Select Class Schedule</option>
                      {courseScheduleOptions.map((weekType) => <option key={weekType} value={weekType === 'WEEKEND' ? 'Weekend' : 'Weekday'}>{weekType === 'WEEKEND' ? 'Weekend' : 'Weekday'}</option>)}
                    </select>
                  </Field>
                  <Field label="Course Mode" required>
                    <select value={draft.courseMode || ''} onChange={(event) => { updateStudentCourseDraft(courseId, 'courseMode', event.target.value); updateStudentCourseDraft(courseId, 'batchId', ''); updateStudentCourseDraft(courseId, 'batchName', ''); updateStudentCourseDraft(courseId, 'batchTiming', '') }} disabled={studentFormMode === 'view'}>
                      <option value="">Select Course Mode</option>
                      {getAllowedCourseModes(course?.mode).map((mode) => <option key={mode} value={mode === 'ONLINE' ? 'Online' : 'Offline'}>{mode === 'ONLINE' ? 'Online' : 'Offline'}</option>)}
                    </select>
                  </Field>
                  <Field label="Select Batch" required>
                    <select value={draft.batchId || ''} onChange={(event) => {
                      const batch = batchOptions.find((item) => item.batchId === event.target.value)
                      updateStudentCourseDraft(courseId, 'batchId', event.target.value)
                      updateStudentCourseDraft(courseId, 'batchName', batch?.batchName || '')
                      updateStudentCourseDraft(courseId, 'batchTiming', batch?.batchTiming || '')
                      updateStudentCourseDraft(courseId, 'courseStartDate', batch?.courseStartDate || draft.courseStartDate || '')
                      updateStudentCourseDraft(courseId, 'courseEndDate', batch?.courseEndDate || '')
                      updateStudentCourseDraft(courseId, 'facultyId', batch?.facultyId || '')
                      updateStudentCourseDraft(courseId, 'facultyName', batch?.facultyName || '')
                    }} disabled={studentFormMode === 'view' || !draft.classSchedule || !draft.courseMode}>
                      <option value="">{draft.classSchedule && draft.courseMode ? 'Select Batch' : 'Select schedule and mode first'}</option>
                      {batchOptions.map((batch) => <option key={batch.batchId} value={batch.batchId} disabled={batch.isFull}>{batch.batchName} - {batch.batchTiming || 'No timing'}</option>)}
                    </select>
                  </Field>
                  <Field label="Batch Timing" required><input value={selectedBatch?.batchTiming || draft.batchTiming || ''} readOnly placeholder="Auto-filled from selected batch" /></Field>
                  <Field label="Course Start Date" required><input type="date" value={draft.courseStartDate || ''} onChange={(event) => { updateStudentCourseDraft(courseId, 'courseStartDate', event.target.value); updateStudentCourseDraft(courseId, 'courseEndDate', '') }} disabled={studentFormMode === 'view'} /></Field>
                  <Field label="Course End Date"><input type="date" value={calculatedCourseEndDate || ''} readOnly placeholder="Auto-calculated from course and batch" /></Field>
                   <Field label="Total Course Amount" required><input type="number" min="0" value={draft.totalCourseAmount ?? draft.courseAmount ?? course?.amount ?? ''} onChange={(event) => updateStudentCourseDraft(courseId, 'totalCourseAmount', event.target.value)} disabled={studentFormMode === 'view'} /></Field>
                   {(() => { const summary = getAllocatedStudentDiscount(courseId, draft, studentSelectedCourseIds, studentArrangementType, studentCommonDiscount, course?.amount || 0); const sharePercent = studentCommonDiscount.type === 'PERCENTAGE' ? ` (${(Number(studentCommonDiscount.value || 0) / studentSelectedCourseIds.length).toFixed(2)}%)` : ''; return <><Field label="Final Course Amount"><input type="text" value={formatBranchRupees(summary.finalCourseAmount)} readOnly /></Field><div className="student-course-discount-summary"><span>Discount Share: <strong>{formatBranchRupees(summary.discountAmount)}{sharePercent}</strong></span>{summary.error ? <small className="field-error">{summary.error}</small> : null}</div></> })()}
                  {studentSelectedCourseIds.length < 2 ? <Field label="Payment Plan" required><select value={draft.paymentPlanId || ''} onChange={(event) => { const plan = (course?.paymentPlans || []).find((item) => String(item.id) === event.target.value); updateStudentCourseDraft(courseId, 'paymentPlanId', event.target.value); updateStudentCourseDraft(courseId, 'paymentPlan', plan?.templateName || '') }} disabled={studentFormMode === 'view'}><option value="">Select Payment Plan</option>{(course?.paymentPlans || []).map((plan) => <option key={plan.id} value={plan.id}>{plan.templateName}</option>)}</select></Field> : null}
                </div>}
              </section>
            )
          })}
          {studentSelectedCourseIds.length >= 2 ? (
            <section className="student-course-total-summary">
              <div className="student-course-total-summary-breakdown">
                <span>{studentArrangementType === 'SEQUENTIAL' ? 'Current Course Amount' : 'Course-wise Amount'}</span>
                {amountCourseIds.map((courseId) => {
                  const course = studentCourseOptions.find((item) => String(item.id) === String(courseId))
                  const draft = getStudentCourseDraft(courseId)
                   const summary = getAllocatedStudentDiscount(courseId, draft, studentSelectedCourseIds, studentArrangementType, studentCommonDiscount, course?.amount || 0)
                   return <div className="student-course-total-summary-row" key={courseId}><span>{course?.name || draft.courseName || courseId}</span><strong>{formatBranchRupees(summary.finalCourseAmount)}</strong></div>
                })}
                 <div className="student-course-total-summary-grand"><strong>{admissionOnlyMode ? 'Balance Due' : 'Final Course Amount'}</strong><strong>{formatBranchRupees(admissionOnlyMode ? Math.max(0, multiCourseAmountTotal - leadPaymentCreditAmount) : multiCourseAmountTotal)}</strong></div>
              </div>
              <label className="student-combined-payment-plan-field">
                <span>{studentArrangementType === 'SEQUENTIAL' ? 'Payment Plan for First Course *' : 'Payment Plan for all courses *'}</span>
                <select value={studentCombinedPaymentPlanId} onChange={(event) => { const plan = multiCoursePaymentPlans.find((item) => String(item.id) === event.target.value); setStudentCombinedPaymentPlanId(event.target.value); setStudentCombinedPaymentPlan(plan?.templateName || '') }} disabled={studentFormMode === 'view'}>
                  <option value="">Select Payment Plan</option>
                  {multiCoursePaymentPlans.map((plan) => <option key={plan.id} value={plan.id}>{plan.templateName}</option>)}
                  {!multiCoursePaymentPlans.length ? <option value="" disabled>No payment plans configured for selected courses</option> : null}
                </select>
              </label>
            </section>
          ) : null}
        </div>
      ) : null}

      {studentInstallmentAmounts.length > 0 && (
  <div className="student-payment-installment-section">
    <div className="student-payment-installment-header">
      <div>
        <h4>Payment Schedule</h4>
        <span>
          {selectedStudentSchedulePaymentPlan?.templateName || 'Selected Payment Plan'}
        </span>
        {studentForm.feePaymentDeadline ? (
          <small className="field-hint">
            70% Payment Deadline: {studentForm.feePaymentDeadline}
          </small>
        ) : null}
      </div>

      <div className="student-payment-installment-total">
          <span>{admissionOnlyMode ? 'Balance Due' : studentArrangementType === 'SEQUENTIAL' && studentSelectedCourseIds.length >= 2 ? 'First Course Amount' : studentSelectedCourseIds.length >= 2 ? 'Total Course Amount' : 'Final Course Amount'}</span>
        <strong>
          ₹{Number(
            String(admissionOnlyMode ? Math.max(Number(studentScheduleAmount || 0) - leadPaymentCreditAmount, 0) : studentScheduleAmount || '').replace(/,/g, '')
          ).toLocaleString('en-IN')}
        </strong>
      </div>
    </div>

    <div className="student-payment-installment-table-wrapper">
      <table className="student-payment-installment-table">
        <thead>
          <tr>
            <th>Installment</th>
            <th>Amount</th>
            <th>Due Date</th>
          </tr>
        </thead>

        <tbody>
         {studentInstallmentAmounts.map((amount, index) => (
  <tr key={`student-installment-${index}`}>
    <td>Installment {index + 1}</td>

    <td>
      {formatBranchRupees(studentInstallmentBalanceRows[index]?.amountDue ?? amount)}
      {studentInstallmentBalanceRows[index]?.creditApplied > 0 ? (
        <div style={{ marginTop: '4px', fontSize: '11px', color: '#526581' }}>
          Lead payment credit: −{formatBranchRupees(studentInstallmentBalanceRows[index].creditApplied)}
        </div>
      ) : null}
      {studentInstallmentSchedule[index]?.courseAllocations?.length ? (
        <div style={{ marginTop: '4px', fontSize: '11px', color: '#526581' }}>
          {studentInstallmentSchedule[index].courseAllocations.map((allocation) => (
            <div key={`${allocation.courseId}-${index}`}>
              {allocation.courseName}: {formatBranchRupees(allocation.allocatedAmount)}
            </div>
          ))}
        </div>
      ) : null}
    </td>

    <td>
      <input
        type="date"
        value={studentInstallmentDueDates[index] || ''}
        onChange={(e) => {
          const value = e.target.value
          setStudentInstallmentDatesCustomized(true)
          setStudentInstallmentDueDates((current) => {
            const next = [...current]
            next[index] = value
            return next
          })
        }}
        disabled={studentFormMode === 'view'}
        className="student-installment-due-date-input"
      />
    </td>
  </tr>
))}

          <tr className="student-payment-installment-total-row">
            <td>
              <strong>Total</strong>
            </td>
            <td>
              <strong>{formatBranchRupees(studentInstallmentBalanceRows.reduce((sum, row) => sum + row.amountDue, 0))}</strong>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
)}

    </div>
  )}

</div>

              {batchAlreadyStartedMessage ? (
                <div className="course-validation-note" role="status">
                  <span>{batchAlreadyStartedMessage}</span>
                </div>
              ) : null}

              {studentFormError ? (
                <div className="course-validation-note course-validation-error" style={{ color: '#dc2626' }}>
                  <span style={{ color: '#dc2626' }}>{studentFormError}</span>
                </div>
              ) : null}

              <div className="course-form-actions">
                {studentFormMode === 'view' ? (
                  <button
                    type="button"
                    className="button button-ghost"
                    onClick={() => {
                  setIsStudentFormOpen(false)
                      setStudentFormStep(1)
                  if (admissionOnlyMode) onAdmissionCancel?.()
                    }}
                  >
                    Close
                  </button>
                ) : studentFormStep === 1 ? (
                  <>
                    <button
                      type="button"
                      className="button button-ghost"
                      onClick={() => {
                        setIsStudentFormOpen(false)
                        setStudentFormStep(1)
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="button button-solid"
                      onClick={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        handleStudentStepNext()
                      }}
                    >
                      Next
                    </button>
                  </>
                ) : studentFormStep === 2 ? (
                  <>
                    <button type="button" className="button button-ghost" onClick={handleStudentStepBack}>
                      Back
                    </button>
                    <button
                      type="button"
                      className="button button-solid"
                      onClick={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        handleStudentStepNext()
                      }}
                    >
                      Next
                    </button>
                  </>
                ) : (
                  <>
                    {!isStudentSaving ? (
                      <button type="button" className="button button-ghost" onClick={handleStudentStepBack}>
                        Back
                      </button>
                    ) : null}
                    <button type="submit" className="button button-solid" disabled={isStudentSaving}>
                      {isStudentSaving ? 'Saving...' : (studentFormMode === 'add' ? 'Submit' : 'Save Changes')}
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                className="course-modal-close"
                onClick={() => {
                  setIsStudentFormOpen(false)
                  setStudentFormStep(1)
                }}
                aria-label="Close student form"
              >
                <X size={22} strokeWidth={2} />
              </button>
            </form>
          </div>
        ) : null}


        {/* ── STUDENT DELETE CONFIRM ── */}
        {studentDeleteTarget ? (
          <div className="branch-modal-backdrop" role="presentation">
            <div
              className="branch-success-modal super-admin-logout-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="student-delete-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="branch-modal-close"
                aria-label="Close delete confirmation"
                onClick={() => setStudentDeleteTarget(null)}
                disabled={isStudentDeleting}
              >
                <X size={22} strokeWidth={2} />
              </button>

              <h2 id="student-delete-title">Delete Student?</h2>

              <p className="branch-delete-copy">
                Are you sure you want to delete this student?
              </p>

              <div className="branch-modal-actions">
                <button
                  type="button"
                  className="branch-modal-cancel"
                  onClick={() => setStudentDeleteTarget(null)}
                  disabled={isStudentDeleting}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="branch-modal-submit is-danger"
                  onClick={handleStudentDeleteConfirm}
                  disabled={isStudentDeleting}
                >
                  {isStudentDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* ── LOGOUT CONFIRM ── */}
        {isWidgetCustomizerOpen ? (
          <div className="branch-modal-backdrop" role="presentation">
            <div className="dashboard-widget-customize-modal" role="dialog" aria-modal="true" aria-labelledby="customize-dashboard-title" onClick={(event) => event.stopPropagation()}>
              <div className="dashboard-widget-customize-header">
                <div className="dashboard-widget-customize-heading"><h2 id="customize-dashboard-title">Customize Dashboard</h2></div>
                <button type="button" className="branch-modal-close" aria-label="Close dashboard customization" onClick={() => { setDashboardWidgets(savedDashboardWidgets); setIsWidgetCustomizerOpen(false) }}><X size={22} strokeWidth={2} /></button>
              </div>
              <p className="dashboard-widget-customize-description">Choose the cards you want to display and arrange their order.</p>
              <div className="dashboard-widget-customize-layout">
                <section className="dashboard-widget-customize-main">
                  <div className="dashboard-widget-customize-toolbar"><label className="dashboard-widget-search"><Search size={17} /><input type="search" value={widgetSearchQuery} onChange={(event) => setWidgetSearchQuery(event.target.value)} placeholder="Search widgets..." aria-label="Search dashboard widgets" /></label><label className="dashboard-widget-select-all-control"><input type="checkbox" checked={areAllDashboardWidgetsVisible} onChange={(event) => setAllDashboardWidgetsVisible(event.target.checked)} disabled={!dashboardWidgets.length} /><span>Select all</span></label><span className="dashboard-widget-selected-count" aria-disabled="true">{visibleDashboardWidgetCount} selected</span></div>
                  <div className="dashboard-widget-customize-list">
                    {dashboardWidgets.filter((widget) => `${widget.widgetName} ${widget.category} ${widget.description || ''}`.toLowerCase().includes(widgetSearchQuery.trim().toLowerCase())).map((widget) => { const isVisible = widget.isVisible !== false; const isPinned = widget.isPinned === true; const WidgetIcon = dashboardWidgetIconByKey[widget.widgetKey] || LayoutDashboard; const widgetName = widget.widgetKey === 'batch_availability' ? 'Batch Availability' : widget.widgetName; const widgetDescription = widget.widgetKey === 'batch_availability' ? 'Batches ending' : (widget.description || widget.category); return <label key={widget.widgetKey} className={`dashboard-widget-customize-item ${isVisible ? 'is-selected' : ''}`} draggable onDragStart={() => setDraggedDashboardWidget(widget.widgetKey)} onDragOver={(event) => event.preventDefault()} onDrop={() => moveDashboardWidget(widget.widgetKey)}><GripVertical className="dashboard-widget-customize-drag" size={18} aria-hidden="true" /><input type="checkbox" checked={isVisible} onChange={() => toggleDashboardWidget(widget.widgetKey)} /><span className="dashboard-widget-customize-card-icon"><WidgetIcon size={19} /></span><span className="dashboard-widget-customize-item-copy"><strong>{widgetName}</strong><small>{widgetDescription}</small></span><button type="button" className={`dashboard-widget-customize-pin ${isPinned ? 'is-pinned' : ''}`} onClick={(event) => { event.preventDefault(); event.stopPropagation(); toggleDashboardWidgetPin(widget.widgetKey) }} aria-label={`${isPinned ? 'Unpin' : 'Pin'} ${widgetName}`} title={isPinned ? 'Unpin from top' : 'Pin to top'}><Pin size={15} /></button><span className="dashboard-widget-customize-check" aria-hidden="true">{isVisible ? <Check size={14} strokeWidth={3} /> : null}</span></label> })}
                  </div>
                </section>
              </div>
              <div className="branch-modal-actions">
                <button type="button" className="branch-modal-cancel dashboard-widget-reset-button" disabled={isWidgetSaving} onClick={() => setDashboardWidgets(defaultDashboardWidgets)}><RefreshCcw size={15} /> Reset to Default</button>
                <button type="button" className="branch-modal-submit" disabled={isWidgetSaving || !dashboardWidgets.length} onClick={saveDashboardWidgetChanges}>{isWidgetSaving ? 'Saving...' : 'Save Changes'}</button>
              </div>
            </div>
          </div>
        ) : null}

        {isLogoutConfirmOpen ? (
          <div className="branch-modal-backdrop" role="presentation">
            <div className="branch-success-modal super-admin-logout-modal" role="dialog" aria-modal="true" aria-labelledby="logout-confirm-title" onClick={(event) => event.stopPropagation()}>
              <button type="button" className="branch-modal-close" aria-label="Close logout confirmation" onClick={closeLogoutConfirm}>
                <X size={22} strokeWidth={2} />
              </button>
              <h2 id="logout-confirm-title">
                {isBranchAdminWorkLogEnabled ? 'Confirm Logout' : 'Are you sure you want to logout?'}
              </h2>
              <p className="branch-logout-description">
                {isBranchAdminWorkLogEnabled ? 'Are you leaving for the day, or will you return to continue your work?' : 'Your session will be signed out securely.'}
              </p>
              {logoutError ? <p className="faculty-attendance-error" role="alert">{logoutError}</p> : null}
              <div className={`branch-modal-actions${isBranchAdminWorkLogEnabled ? ' is-work-log-actions' : ''}`}>
                {!isBranchAdminWorkLogEnabled ? <button type="button" className="branch-modal-cancel" disabled={logoutLoading} onClick={closeLogoutConfirm}>Cancel</button> : null}
                {isBranchAdminWorkLogEnabled ? (
                  <>
                    <button type="button" className="branch-modal-cancel" disabled={logoutLoading} onClick={() => handleConfirmLogout('return')}>
                      {logoutLoading ? 'Saving...' : 'Yes, I will Return'}
                    </button>
                    <button type="button" className="branch-modal-submit is-danger" disabled={logoutLoading} onClick={() => handleConfirmLogout('done')}>
                      {logoutLoading ? 'Saving...' : 'No, I am Done for Today'}
                    </button>
                  </>
                ) : (
                  <button type="button" className="branch-modal-submit is-danger" disabled={logoutLoading} onClick={() => handleConfirmLogout('done')}>
                    {logoutLoading ? 'Logging out...' : 'Logout'}
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {/* ── STUDENT SUCCESS POPUP ── */}
        {studentSuccessPopup ? (
          <div className="branch-modal-backdrop" role="presentation">
            <div
              className="branch-success-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="student-success-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="branch-modal-close"
                aria-label="Close success popup"
                onClick={() => setStudentSuccessPopup(null)}
              >
                <X size={22} strokeWidth={2} />
              </button>

              <div className="branch-success-hero" aria-hidden="true">
                <span className="branch-success-hero-ring" />
                <span className="branch-success-hero-icon">
                  <CheckCircle2 size={30} strokeWidth={2.1} />
                </span>
              </div>

              <div className="branch-success-copy">
                <p className="branch-success-kicker">Success</p>

                <h2 id="student-success-title">
                  {studentSuccessPopup.title}
                </h2>

                <p>{studentSuccessPopup.message}</p>
              </div>

              <div className="branch-success-actions">
                <button
                  type="button"
                  className="branch-success-primary"
                  onClick={acknowledgeStudentSuccess}
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        ) : null}
        {discontinuationReview ? (
          <div className="branch-modal-backdrop student-discontinuation-review-backdrop" role="presentation">
            <form
              className="student-discontinuation-review-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="student-discontinuation-review-title"
              onSubmit={submitStudentDiscontinuationOutcome}
            >
              <button
                type="button"
                className="branch-modal-close"
                aria-label="Close contact outcome form"
                onClick={() => setDiscontinuationReview(null)}
              >
                <X size={21} strokeWidth={2.2} />
              </button>
              <p className="student-discontinuation-review-kicker">Contact outcome</p>
              <h2 id="student-discontinuation-review-title">Record student response</h2>
              <p className="student-discontinuation-review-message">
                {discontinuationOutcome === 'DISCONTINUE'
                  ? 'Confirm the call notes, then send this request to Super Admin for final approval.'
                  : 'Call the student and record the response before continuing this follow-up.'}
              </p>
              <div className="student-discontinuation-review-scroll">
                <label className="student-discontinuation-review-field">
                  Outcome
                  <select value={discontinuationOutcome} onChange={(event) => setDiscontinuationOutcome(event.target.value)}>
                    <option value="DISCONTINUE">Student wants to discontinue</option>
                    <option value="CONTINUE">Student will continue</option>
                    <option value="UNABLE_TO_CONTACT">Unable to contact</option>
                    {!(String(discontinuationReview?.requestDescription || '').startsWith('MOTIVATION_FOLLOW_UP:') || String(discontinuationReview?.requestDescription || '').startsWith('MOTIVATION_CONTINUE_ABSENT:')) ? <option value="REJECT">Reject request</option> : null}
                  </select>
                </label>
                {discontinuationOutcome !== 'UNABLE_TO_CONTACT' ? <label className="student-discontinuation-review-field">
                  {discontinuationOutcome === 'REJECT' ? 'Rejection reason (required)' : `Call notes ${discontinuationOutcome === 'DISCONTINUE' ? '(required)' : '(optional)'}`}
                  <textarea
                    value={discontinuationNote}
                    onChange={(event) => setDiscontinuationNote(event.target.value)}
                    rows={4}
                    placeholder={discontinuationOutcome === 'REJECT' ? 'Explain why this request is being rejected.' : 'Record what the student said and the next action.'}
                    required={['REJECT', 'DISCONTINUE'].includes(discontinuationOutcome)}
                  />
                </label> : null}
                {discontinuationOutcome === 'UNABLE_TO_CONTACT' ? <label className="student-discontinuation-review-field">
                  Next follow-up date (required)
                  <input
                    type="date"
                    value={discontinuationFollowUpDate}
                    onChange={(event) => setDiscontinuationFollowUpDate(event.target.value)}
                    required={discontinuationOutcome === 'UNABLE_TO_CONTACT'}
                  />
                </label> : null}
                {discontinuationOutcome === 'CONTINUE' && (String(discontinuationReview?.requestDescription || '').startsWith('MOTIVATION_FOLLOW_UP:') || String(discontinuationReview?.requestDescription || '').startsWith('MOTIVATION_CONTINUE_ABSENT:')) ? <label className="student-discontinuation-review-field">
                  Continue date (required)
                  <input
                    type="date"
                    value={discontinuationFollowUpDate}
                    onChange={(event) => setDiscontinuationFollowUpDate(event.target.value)}
                    required
                  />
                </label> : null}
              </div>
              <div className="student-discontinuation-review-actions">
                <button type="button" className="student-discontinuation-secondary" onClick={() => setDiscontinuationReview(null)}>Cancel</button>
                <button type="submit" className="notifications-item-view-button" disabled={isDiscontinuationReviewSaving}>
                  {isDiscontinuationReviewSaving ? 'Sending...' : discontinuationOutcome === 'DISCONTINUE' ? 'Send to Super Admin' : 'Save Contact Outcome'}
                </button>
              </div>
            </form>
          </div>
        ) : null}
        <BranchAttendanceReportModal
          key={`${attendanceReportTarget?.mode || ''}:${attendanceReportTarget?.record?.id || attendanceReportTarget?.record?.studentId || attendanceReportTarget?.record?.batchId || ''}:${attendanceReportTarget?.courseId || ''}`}
          isOpen={Boolean(attendanceReportTarget)}
          mode={attendanceReportTarget?.mode || 'student'}
          record={attendanceReportTarget?.record}
          courseId={attendanceReportTarget?.courseId || ''}
          branchId={branchProfile?.id || branchProfile?.branchId || branchData?.id || branchData?.branchId || ''}
          onClose={() => setAttendanceReportTarget(null)}
        />
        {inactiveBranchActionPopup ? (
          <div className="branch-modal-backdrop" role="presentation">
            <div
              className="inactive-branch-action-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="inactive-branch-action-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="branch-modal-close"
                aria-label="Close inactive branch message"
                onClick={() => setInactiveBranchActionPopup(false)}
              >
                <X size={21} strokeWidth={2.2} />
              </button>
              <div className="inactive-branch-action-icon" aria-hidden="true">
                <Shield size={25} strokeWidth={2.1} />
              </div>
              <p className="inactive-branch-action-kicker">View-only access</p>
              <h2 id="inactive-branch-action-title">Branch is inactive</h2>
              <p>This branch is inactive, so new changes cannot be created, edited, or deleted.</p>
              <button
                type="button"
                className="inactive-branch-action-ok"
                onClick={() => setInactiveBranchActionPopup(false)}
              >
                Okay
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}
