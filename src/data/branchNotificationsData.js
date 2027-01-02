import { AlertTriangle, BadgeCheck, Bell, CheckCircle2, UsersRound, Mail } from 'lucide-react'
import { loadNotifications } from '../lib/notificationStore'

function normalizeNotificationMessage(value) {
  return String(value || '').replace(/[\u00c3\u00c2\u00e2][^0-9]{1,12}(?=\d)/g, '\u20b9')
}

function formatNotificationTime(createdAt) {
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return ''

  const diffMs = Date.now() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins} mins ago`
  if (diffHours < 24) return `${diffHours} hrs ago`
  if (diffDays < 7) return `${diffDays} days ago`

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function getNotificationIcon(kind) {
  switch (kind) {
    case 'branch-created':
      return BadgeCheck
    case 'branch-mail':
      return Mail
    case 'branch-login':
      return CheckCircle2
    case 'course-edit-request':
    case 'course-edit-request-accepted':
    case 'course-edit-request-rejected':
    case 'course-edit-module-updated':
    case 'branch-course-edit-request':
    case 'branch-course-edit-accepted':
    case 'branch-course-edit-rejected':
    case 'branch-course-edit-updated':
      return Bell
    case 'faculty-progress-status':
    case 'branch-progress-status':
      return AlertTriangle
    case 'branch-faculty-login':
    case 'faculty-login':
      return UsersRound
    default:
      return Bell
  }
}

export function normalizeBranchNotification(notification = {}) {
  const kind = String(notification.kind || '').trim().toLowerCase()
  const title = String(notification.title || '').trim()
  const normalizedMessage = normalizeNotificationMessage(notification.message).trim()
  const message = kind === 'sales-crm-admission'
    ? normalizedMessage.replace(/\s+(Student ID:|Lead ID:|Branch:|Course:|Faculty:|Batch:|Training Mode:|Schedule:)/g, '\n$1')
    : normalizedMessage
  const createdAt =
    String(notification.createdAt || '').trim() ||
    String(notification.updatedAt || '').trim() ||
    new Date().toISOString()
  const isFacultyLogin = kind === 'branch-faculty-login' || kind === 'faculty-login'
  const isCourseEditRequest = kind === 'branch-course-edit-request' || kind === 'course-edit-request'
  const isCourseEditAccepted =
    kind === 'branch-course-edit-accepted' || kind === 'course-edit-request-accepted'
  const isCourseEditRejected =
    kind === 'branch-course-edit-rejected' || kind === 'course-edit-request-rejected'
  const isCourseEditUpdated =
    kind === 'branch-course-edit-updated' || kind === 'course-edit-module-updated'
  const isProgressStatus =
    kind === 'faculty-progress-status' || kind === 'branch-progress-status'
  const isFacultyReportShared = kind === 'faculty-report-shared'
  const isSequentialCourseScheduling = kind === 'sequential-course-scheduling-required'
  const isAccountRoleUpdated = kind === 'account-role-updated'
  const isEmailChanged = kind === 'email-changed'
  const isBranchAdminReplaced = kind === 'branch-admin-replaced'
  const leadCategoryLabel =
    kind === 'lead-follow-up-scheduled'
      ? 'Scheduled Follow-up'
      : kind === 'lead-follow-up-overdue'
        ? 'Overdue Follow-up'
        : kind === 'lead-follow-up-due' && String(notification.requestDescription || '').startsWith('LEAD_FOLLOW_UP_DAILY:')
          ? 'Daily Reminder'
          : kind === 'lead-follow-up-due' && /^LEAD_FOLLOW_UP_REMINDER:[^:]+:\d{4}-\d{2}-\d{2}:\d{2}:\d{2}$/i.test(notification.requestDescription || '')
            ? 'Same-day Timed Reminder'
            : kind === 'lead-follow-up-due'
              ? 'Follow-up Due'
              : ''
  const branchId = String(notification.branchId || notification.targetBranchId || '').trim()
  const branchEmail = String(notification.targetBranchEmail || '').trim().toLowerCase()

  return {
    id: String(notification.id || '').trim(),
    kind: kind || 'general',
    tone:
      String(notification.tone || (isCourseEditAccepted ? 'green' : isCourseEditUpdated || isSequentialCourseScheduling ? 'amber' : isFacultyLogin ? 'green' : 'blue'))
        .trim() || 'blue',
    title:
      title ||
      (isAccountRoleUpdated
        ? 'Account Role Updated'
        : isEmailChanged
          ? 'Email Changed'
          : isBranchAdminReplaced
            ? 'Branch Admin Replaced'
      : isFacultyLogin
        ? `${notification.facultyName || notification.facultyEmail || 'Faculty'} logged in`
        : isCourseEditRequest
          ? `${notification.courseName || 'Course'} edit request`
          : isCourseEditAccepted
            ? `${notification.courseName || 'Course'} edit approved`
            : isCourseEditUpdated
              ? `${notification.courseName || 'Course'} updated`
              : isProgressStatus
                ? 'Progress Status Notification'
                : isFacultyReportShared
          ? 'Faculty report shared'
          : isSequentialCourseScheduling
            ? 'Schedule the student\'s next course'
          : 'Notification'),
    message:
      message ||
      (isAccountRoleUpdated
        ? `${notification.targetBranchName || 'Your branch'} account access was updated to ${notification.newAccountType || notification.accountType || 'a new role'}.`
        : isEmailChanged
          ? 'Your account email address was changed successfully.'
          : isBranchAdminReplaced
            ? 'A new Branch Admin was assigned to your branch.'
      : isFacultyLogin
        ? `${notification.facultyName || 'Faculty'} signed in with ${notification.facultyEmail || 'their account'}.`
        : isCourseEditRequest
          ? `${notification.facultyName || 'Faculty'} requested changes for ${notification.courseName || 'the course'}.`
          : isCourseEditAccepted
          ? `Open Edit is now available for ${notification.courseName || 'the course'}.`
          : isCourseEditRejected
            ? `${notification.requestDescription || notification.message || 'The edit request was rejected.'}`
              : isCourseEditUpdated
                ? `${notification.facultyName || 'Faculty'} saved module and submodule changes for ${notification.courseName || 'the course'}.`
              : isProgressStatus
                ? notification.summary || notification.message || ''
                : isFacultyReportShared
                  ? message || 'A faculty report is ready to view.'
        : ''),
    time: formatNotificationTime(createdAt),
    categoryLabel:
      leadCategoryLabel || (isCourseEditRequest
        ? String(notification.requestStatus || '').trim().toLowerCase() === 'rejected'
          ? 'Rejected'
          : String(notification.requestStatus || '').trim().toLowerCase() === 'accepted'
            ? 'Accepted'
            : 'Pending'
        : isCourseEditAccepted
          ? 'Accepted'
          : isCourseEditRejected
            ? 'Rejected'
            : isCourseEditUpdated
              ? 'Updated'
              : isProgressStatus
                ? String(notification.statusLabel || 'Progress Status').trim() || 'Progress Status'
                : isFacultyReportShared
                  ? 'Faculty report'
                  : isSequentialCourseScheduling
                    ? 'Course scheduling'
                : isAccountRoleUpdated
                  ? 'Account access'
                  : isEmailChanged
                    ? 'Account'
                    : isBranchAdminReplaced
                      ? 'Branch Admin'
                : isFacultyLogin
                  ? 'Faculty'
                : String(notification.actionLabel || '').trim() || 'View'),
    unread: !notification.read,
    dropdownViewed: Boolean(notification.dropdownViewed),
    icon: getNotificationIcon(kind),
    createdAt,
    targetSection:
      String(notification.targetSection || '').trim() ||
      (leadCategoryLabel
        ? 'lead-management'
        : isCourseEditRequest || isCourseEditAccepted || isCourseEditUpdated
        ? 'courses'
        : isFacultyReportShared
          ? 'exams-results'
        : isSequentialCourseScheduling
          ? 'students'
        : isAccountRoleUpdated || isEmailChanged || isBranchAdminReplaced
          ? 'account'
        : isFacultyLogin
          ? 'faculty'
          : 'batches'),
    facultyName: String(notification.facultyName || '').trim(),
    facultyId: String(notification.facultyId || '').trim(),
    facultyEmail: String(notification.facultyEmail || '').trim(),
    branchId,
    targetBranchId: branchId,
    targetUserId: String(notification.targetUserId || '').trim(),
    targetBranchEmail: branchEmail,
    targetBranchName: String(notification.targetBranchName || '').trim(),
    courseId: String(notification.courseId || '').trim(),
    courseCode: String(notification.courseCode || '').trim(),
    courseName: String(notification.courseName || '').trim(),
    requestId: String(notification.requestId || '').trim(),
    requestStatus: String(notification.requestStatus || '').trim(),
    requestTitle: String(notification.requestTitle || '').trim(),
    requestReason: String(notification.requestReason || '').trim(),
    requestDescription: String(notification.requestDescription || '').trim(),
    leaveRequestId: String(notification.leaveRequestId || '').trim(),
    requestedChanges: String(notification.requestedChanges || '').trim(),
    changeSummary: String(notification.changeSummary || '').trim(),
    summary: String(notification.summary || '').trim(),
    studentId: String(notification.studentId || '').trim(),
    studentName: String(notification.studentName || '').trim(),
    leadId: String(notification.leadId || '').trim(),
    leadName: String(notification.leadName || notification.studentName || '').trim(),
    leadStage: String(notification.leadStage || notification.stage || '').trim(),
    followUpDate: String(notification.followUpDate || notification.nextFollowUpDate || '').trim(),
    followUpTime: String(notification.followUpTime || notification.nextFollowUpTime || '').trim(),
    followUpDetails: String(notification.followUpDetails || notification.followUpDescription || '').trim(),
    leaveType: String(notification.leaveType || '').trim(),
    leaveStartDate: String(notification.leaveStartDate || notification.startDate || notification.fromDate || '').trim(),
    leaveEndDate: String(notification.leaveEndDate || notification.endDate || notification.toDate || '').trim(),
    leaveDetails: String(notification.leaveDetails || notification.leaveReason || notification.reason || '').trim(),
    paymentAmount: String(notification.paymentAmount || notification.amount || '').trim(),
    paymentStatus: String(notification.paymentStatus || '').trim(),
    paymentDetails: String(notification.paymentDetails || '').trim(),
    courseProgress: String(notification.courseProgress || '').trim(),
    paidProgress: String(notification.paidProgress || '').trim(),
    statusKey: String(notification.statusKey || '').trim(),
    statusLabel: String(notification.statusLabel || '').trim(),
    recipientLabel: String(notification.recipientLabel || '').trim(),
    accountType: String(notification.accountType || '').trim(),
    newAccountType: String(notification.newAccountType || '').trim(),
  }
}

export function doesBranchNotificationBelongToBranch(notification = {}, branch = {}) {
  const normalizedNotification = normalizeBranchNotification(notification)
  const normalizedBranchIds = new Set(
    [branch.id, branch.branchId]
      .map((value) => String(value || '').trim())
      .filter(Boolean),
  )
  const normalizedBranchEmail = String(branch.branchEmail || '').trim().toLowerCase()

  if (!normalizedBranchIds.size && !normalizedBranchEmail) {
    return false
  }

  const notificationBranchId = String(
    normalizedNotification.targetBranchId || normalizedNotification.branchId || '',
  ).trim()
  const notificationBranchEmail = String(normalizedNotification.targetBranchEmail || '').trim().toLowerCase()

  if (normalizedBranchIds.size && notificationBranchId) {
    return normalizedBranchIds.has(notificationBranchId)
  }

  if (normalizedBranchEmail && notificationBranchEmail) {
    return notificationBranchEmail === normalizedBranchEmail
  }

  return false
}

export function isProgressGeneratedCourseModuleNotification(notification = {}) {
  const normalized = normalizeBranchNotification(notification)
  const kind = String(normalized.kind || '').trim().toLowerCase()
  const message = String(normalized.message || '').trim().toLowerCase()

  return (
    kind === 'course-edit-module-updated' &&
    message.includes('module progress') &&
    message.includes('sub-module progress') &&
    message.includes('course progress')
  )
}

export function groupByDate(notifications = []) {
  const groups = new Map()

  notifications
    .slice()
    .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
    .forEach((notification) => {
      const date = new Date(notification.createdAt)
      if (Number.isNaN(date.getTime())) return

      const today = new Date()
      const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`
      const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
      const yesterday = new Date(today)
      yesterday.setDate(today.getDate() - 1)
      const yesterdayKey = `${yesterday.getFullYear()}-${yesterday.getMonth()}-${yesterday.getDate()}`

      const label =
        dateKey === todayKey
          ? 'Today'
          : dateKey === yesterdayKey
            ? 'Yesterday'
            : new Intl.DateTimeFormat('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              }).format(date)

      if (!groups.has(label)) {
        groups.set(label, [])
      }

      groups.get(label).push(notification)
    })

  return Array.from(groups.entries()).map(([label, items]) => ({
    label,
    items,
  }))
}

export function getBranchNotificationSections({ hideViewed = false } = {}) {
  const branchNotifications = loadNotifications()
    .map(normalizeBranchNotification)
    .filter((notification) => !hideViewed || !notification.dropdownViewed)

  if (branchNotifications.length) {
    return groupByDate(branchNotifications)
  }

  return []
}

export function getBranchNotificationItems(options = {}) {
  return getBranchNotificationSections(options).flatMap((section) => section.items)
}

export function getBranchUnreadNotificationCount({ hideViewed = false } = {}) {
  return getBranchNotificationItems({ hideViewed }).filter((item) => item.unread).length
}
