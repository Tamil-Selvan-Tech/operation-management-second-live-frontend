import { request } from './apiClient'
import {
  subscribeSocketEvent,
  SUPER_ADMIN_CONNECTION_READY_EVENT,
  SALES_ADMIN_CONNECTION_READY_EVENT,
} from '../realtime/socketClient'

const SUPER_ADMIN_NOTIFICATION_SOCKET_EVENTS = [
  SUPER_ADMIN_CONNECTION_READY_EVENT,
  SALES_ADMIN_CONNECTION_READY_EVENT,
  'notification.created',
  'notification.updated',
  'notification.read',
]

const notificationRealtimeListeners = new Set()
let notificationRealtimeUnsubscribers = []

function ensureNotificationRealtimeBridge() {
  if (notificationRealtimeUnsubscribers.length || typeof window === 'undefined') return

  notificationRealtimeUnsubscribers = SUPER_ADMIN_NOTIFICATION_SOCKET_EVENTS.map((eventName) =>
    subscribeSocketEvent(eventName, (payload) => {
      notificationRealtimeListeners.forEach((listener) => listener(payload, eventName))
    }),
  )
}

export function subscribeSuperAdminNotificationEvents(listener) {
  if (typeof listener !== 'function') return () => {}

  notificationRealtimeListeners.add(listener)
  ensureNotificationRealtimeBridge()

  return () => {
    notificationRealtimeListeners.delete(listener)
    if (notificationRealtimeListeners.size === 0) {
      notificationRealtimeUnsubscribers.forEach((unsubscribe) => unsubscribe())
      notificationRealtimeUnsubscribers = []
    }
  }
}

// Notification bells and dashboard sections can mount together (and React
// StrictMode replays mount effects in development). Share only in-flight GETs
// so identical readers do not hit the API multiple times, while later refreshes
// still fetch fresh data.
const inFlightNotificationRequests = new Map()

function normalizeNotificationMessage(message) {
  return String(message || '').replace(/\bINR\b/gi, '₹')
}

function normalizeFollowUpReminderTime(item) {
  const message = normalizeNotificationMessage(item?.message)
  const scheduledTime = String(item?.requestDescription || '').match(/^LEAD_FOLLOW_UP_REMINDER:[^:]+:\d{4}-\d{2}-\d{2}:(\d{2}):(\d{2})$/i)
  if (!scheduledTime) return { ...item, message }
  const hour = Number(scheduledTime[1])
  const displayTime = `${String(hour % 12 || 12).padStart(2, '0')}:${scheduledTime[2]} ${hour >= 12 ? 'pm' : 'am'}`
  return { ...item, message: message.replace(/\bat\s+\d{1,2}:\d{2}\s*(?:am|pm)\b/i, `at ${displayTime}`) }
}

export function isNotificationAvailable(item, now = new Date()) {
  if (String(item?.kind || '').toUpperCase() !== 'LEAD_FOLLOW_UP_OVERDUE') return true
  const scheduledDate = String(item?.requestDescription || '').match(/^LEAD_FOLLOW_UP_OVERDUE:[^:]+:(\d{4})-(\d{2})-(\d{2})(?::([^:]+))?$/i)
  if (!scheduledDate) return true
  const [, year, month, day, encodedTimezone] = scheduledDate
  const timezone = encodedTimezone ? decodeURIComponent(encodedTimezone) : 'Asia/Kolkata'
  const nextDate = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day) + 1))
  const target = Date.UTC(nextDate.getUTCFullYear(), nextDate.getUTCMonth(), nextDate.getUTCDate(), 9)
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: timezone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(target)).filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]))
  const localAtTarget = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour === 24 ? 0 : parts.hour, parts.minute, parts.second)
  const availableAt = target - (localAtTarget - target)
  return now.getTime() >= availableAt
}

export function filterNotificationsForDisplay(items, now = new Date()) {
  // Daily and overdue are separate reminders with different purposes. Keep both
  // visible when they coexist; overdue remains scheduled for the next morning.
  return (items || []).filter((item) => isNotificationAvailable(item, now))
}

function notificationDedupeKey(notification = {}) {
  const kind = String(notification.kind || '').trim().toUpperCase()
  const requestDescription = String(notification.requestDescription || '').trim()

  // A monthly report is generated for each Sales Admin, but the Super Admin
  // notification feed should announce that report only once.
  if (kind === 'SALES_CRM_MONTHLY_REPORT') {
    // The backend appends a branch id to this marker for branch-scoped
    // recipients: SALES_CRM_MONTHLY_REPORT:YYYY-MM:<branchId>. Ignore that
    // recipient-specific suffix when deduplicating the Super Admin feed.
    const reportMarker = requestDescription.match(/^(SALES_CRM_MONTHLY_REPORT:\d{4}-\d{2})/i)?.[1]
    const title = String(notification.title || '').trim().toLowerCase()
    const reportTitle = title.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})\b/)
    const titleMarker = reportTitle ? `${reportTitle[1]}-${reportTitle[2]}` : title
    return `${kind}:${(reportMarker || titleMarker || requestDescription || 'monthly-report').toUpperCase()}`
  }

  return [
    kind,
    String(notification.title || '').trim().toLowerCase(),
    String(notification.message || '').trim().toLowerCase(),
    requestDescription.toLowerCase(),
    String(notification.targetBranchId || '').trim(),
    String(notification.targetUserId || '').trim(),
  ].join('|')
}

export function dedupeNotifications(items = []) {
  const unique = new Map()

  for (const item of Array.isArray(items) ? items : []) {
    const key = notificationDedupeKey(item)
    const current = unique.get(key)
    if (!current) {
      unique.set(key, item)
      continue
    }

    // Keep the newest record, while retaining unread state if either copy is
    // unread so a duplicate cannot make the notification appear acknowledged.
    const currentTime = new Date(current.createdAt).getTime()
    const itemTime = new Date(item.createdAt).getTime()
    const newest = Number.isFinite(itemTime) && (!Number.isFinite(currentTime) || itemTime > currentTime)
      ? item
      : current
    unique.set(key, { ...newest, read: Boolean(current.read && item.read) })
  }

  return [...unique.values()]
}

// Support both flat and paginated notification responses used by the API.
export function unwrapNotifications(response) {
  const candidates = [
    response?.data?.data,
    response?.data?.notifications,
    response?.data,
    response?.notifications,
    response,
  ]
  const data = candidates.find(Array.isArray) || []
  const envelope = response?.data && !Array.isArray(response.data) ? response.data : response
  return {
    data: data.map(normalizeFollowUpReminderTime),
    meta: envelope?.meta || response?.meta || {},
  }
}

export function getNotifications({ limit = 100, page = 1, targetUserId = '', timeoutMs } = {}) {
  const query = new URLSearchParams({ limit: String(limit), page: String(page) })
  if (targetUserId) query.set('targetUserId', String(targetUserId))
  const path = `/notifications?${query.toString()}`
  const existing = inFlightNotificationRequests.get(path)
  if (existing) return existing

  const pending = request(path, { method: 'GET', ...(timeoutMs ? { timeoutMs } : {}) })
    .finally(() => {
      if (inFlightNotificationRequests.get(path) === pending) {
        inFlightNotificationRequests.delete(path)
      }
    })
  inFlightNotificationRequests.set(path, pending)
  return pending
}

export async function createNotification(payload = {}) {
  return request('/notifications', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
