import { useEffect, useRef, useState } from 'react'
import { Bell, PhoneIncoming, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { useAuth } from '../auth/useAuth'
import { getNotificationItems, getUnreadNotificationCount } from '../data/notificationsData'
import { request } from '../services/apiClient'
import { getIncomingCalls, INCOMING_CALL_EVENT, markIncomingCallRead } from '../lib/incomingCallStore'
import { filterNotificationsForDisplay, getNotifications, isNotificationAvailable, unwrapNotifications } from '../services/notificationService'
import { useSocket } from '../realtime/socketContext'
import { SALES_ADMIN_CONNECTION_READY_EVENT, STUDENT_CONNECTION_READY_EVENT } from '../realtime/socketClient'

export function NotificationBell({ targetUserId = '', readOnlyView = false, onViewAll }) {
  const { role } = useAuth()
  const { subscribeEvent } = useSocket()
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef(null)
  const [remoteItems, setRemoteItems] = useState([])
  const [remoteUnreadCount, setRemoteUnreadCount] = useState(null)
  const [incomingCalls, setIncomingCalls] = useState(() => import.meta.env.DEV ? getIncomingCalls() : [])
  const [error, setError] = useState('')
  const remoteLoadRef = useRef(null)
  const remoteSyncVersionRef = useRef(0)
  const roleKey = String(role).toUpperCase().replace(/[^A-Z0-9]+/g, '_')
  const isSalesAdmin = ['SALES_ADMIN', 'SALESADMIN'].includes(roleKey)
  const isScopedSalesAdmin = Boolean(targetUserId)
  const isRemoteNotifications = roleKey === 'STUDENT' || isSalesAdmin || isScopedSalesAdmin
  const isStudent = roleKey === 'STUDENT'
  const availableRemoteItems = isRemoteNotifications ? filterNotificationsForDisplay(remoteItems) : []
  const callItems = import.meta.env.DEV && isSalesAdmin ? incomingCalls.map((call) => ({ id: `call-${call.id}`, kind: 'incoming-call', title: 'Incoming Call', message: `${call.customerName} · ${call.phoneNumber}`, time: call.createdAt ? new Date(call.createdAt).toLocaleString() : `${call.callDate} ${call.callTime}`, icon: PhoneIncoming, tone: 'blue', featured: !call.isRead, callId: call.id, read: call.isRead })) : []
  const notificationItems = isRemoteNotifications ? [...callItems, ...availableRemoteItems] : getNotificationItems(role)
  const visibleItems = ((isSalesAdmin || isScopedSalesAdmin) ? notificationItems.filter(item => !item.read) : notificationItems).slice(0, isRemoteNotifications ? 3 : 2)
  const unreadCount = isRemoteNotifications
    ? callItems.filter(item => !item.read).length + (Number.isFinite(remoteUnreadCount) ? remoteUnreadCount : remoteItems.filter(item => !item.read && isNotificationAvailable(item)).length)
    : getUnreadNotificationCount(role)

  useEffect(() => {
    const onIncomingCallChange = () => setIncomingCalls(getIncomingCalls())
    window.addEventListener(INCOMING_CALL_EVENT, onIncomingCallChange)
    return () => window.removeEventListener(INCOMING_CALL_EVENT, onIncomingCallChange)
  }, [])

  useEffect(() => {
    if (!isRemoteNotifications) return undefined
    let active = true
    const load = async () => {
      const requestVersion = remoteSyncVersionRef.current
      const pending = remoteLoadRef.current || getNotifications({ limit: 20, page: 1, targetUserId }).then(unwrapNotifications)
      remoteLoadRef.current = pending
      try {
        const body = await pending
        if (active && requestVersion === remoteSyncVersionRef.current) {
          setRemoteItems((body.data || []).map(item => ({ ...item, icon: Bell, time: new Date(item.createdAt).toLocaleString(), featured: !item.read })))
          setRemoteUnreadCount(Number.isFinite(Number(body.meta?.unreadCount)) ? Number(body.meta.unreadCount) : null)
          setError('')
        }
      } catch (err) { if (active) setError(err.message) }
      finally { if (remoteLoadRef.current === pending) remoteLoadRef.current = null }
    }
    void load()
    // Notifications are refreshed on initial mount, when the tab regains focus,
    // or after an explicit notification-producing update. Avoid background polling
    // so every open dashboard does not issue a request every few seconds.
    window.addEventListener('focus', load)
    window.addEventListener('institute-leave-updated', load)
    window.addEventListener('lead-notification-updated', load)
    const applyRealtimeNotification = (payload) => {
      const incoming = payload?.notification || payload
      if (incoming?.id) {
        const normalized = {
          ...incoming,
          icon: Bell,
          time: new Date(incoming.createdAt || Date.now()).toLocaleString(),
          featured: !incoming.read,
        }
        setRemoteItems((current) => {
          const existingIndex = current.findIndex((item) => item.id === normalized.id)
          if (existingIndex < 0) return [normalized, ...current]
          const next = [...current]
          next[existingIndex] = { ...next[existingIndex], ...normalized }
          return next
        })
      }
      // Reconcile with the API in the background. The socket payload above is
      // applied immediately so the bell never waits for a refresh request.
      // Do not reuse an older in-flight request: it may have started before
      // the Branch Admin saved the rejection.
      if (remoteLoadRef.current) remoteLoadRef.current = null
      void load()
    }
    const unsubscribeCreated = subscribeEvent('notification.created', applyRealtimeNotification)
    const unsubscribeUpdated = subscribeEvent('notification.updated', applyRealtimeNotification)
    const unsubscribeDiscontinuation = subscribeEvent('student.discontinuation.updated', applyRealtimeNotification)
    const readyEvent = isStudent
      ? STUDENT_CONNECTION_READY_EVENT
      : (isSalesAdmin || isScopedSalesAdmin) ? SALES_ADMIN_CONNECTION_READY_EVENT : ''
    const unsubscribeReady = readyEvent ? subscribeEvent(readyEvent, load) : undefined
    return () => { active = false; window.removeEventListener('focus', load); window.removeEventListener('institute-leave-updated', load)
      window.removeEventListener('lead-notification-updated', load)
      unsubscribeCreated?.()
      unsubscribeUpdated?.()
      unsubscribeDiscontinuation?.()
      unsubscribeReady?.()
    }
  }, [isRemoteNotifications, targetUserId, subscribeEvent, isStudent, isSalesAdmin, isScopedSalesAdmin])
  const markRead = async (notificationIds = null) => {
    if (!isRemoteNotifications || readOnlyView) return
    const markAll = notificationIds == null
    const unreadIds = notificationIds?.length ? notificationIds : availableRemoteItems.filter(item => !item.read).map(item => item.id)
    if (!markAll && !unreadIds.length) return
    const mutationVersion = ++remoteSyncVersionRef.current
    try {
      const response = await request('/notifications/mark-read', { method: 'PATCH', body: JSON.stringify(markAll ? {} : { notificationIds: unreadIds }) })
      if (mutationVersion !== remoteSyncVersionRef.current) return
      const updatedIds = new Set(unreadIds.map(String))
      setRemoteItems(current => current.map(item => (markAll || updatedIds.has(String(item.id))) ? { ...item, read: true, featured: false } : item))
      if (markAll) setRemoteUnreadCount(0)
      else if (Number.isFinite(Number(response?.data?.unreadCount))) setRemoteUnreadCount(Number(response.data.unreadCount))
      setError('')
    } catch (err) { setError(err.message) }
  }

  const openStudentNotification = (item) => {
    const kind = String(item?.kind || '').toUpperCase().replaceAll('-', '_')
    const description = String(item?.requestDescription || '').toUpperCase()
    if ((isSalesAdmin || isScopedSalesAdmin) && ['SALES_ADMIN_BRANCH_TRANSFER', 'SALES_ADMIN_LEAD_HANDOVER'].includes(kind)) {
      navigate(kind === 'SALES_ADMIN_BRANCH_TRANSFER' ? '/dashboard/sales-admin' : '/dashboard/sales-admin/leads')
      return true
    }
    if (isStudent && (kind === 'STUDENT_DISCONTINUATION' || description.startsWith('DISCONTINUATION_'))) {
      navigate('/student-new-dashboard?section=profile&open=discontinuation')
      return true
    }
    if ((isSalesAdmin || isScopedSalesAdmin) && ['LEAD_FOLLOW_UP_DUE', 'LEAD_FOLLOW_UP_OVERDUE'].includes(kind)) {
      const leadId = description.split(':')[1]
      if (leadId) navigate('/dashboard/sales-admin/leads', { state: { leadId } })
      return true
    }
    if ((isSalesAdmin || isScopedSalesAdmin) && kind === 'SALES_CRM_MONTHLY_REPORT') {
      navigate('/dashboard/sales-admin/reports')
      return true
    }
    if ((isSalesAdmin || isScopedSalesAdmin) && kind === 'PENDING_STUDENT_ADMISSION_REMINDER') {
      navigate('/dashboard/sales-admin/admissions?status=PENDING_HOT')
      return true
    }
    if ((isSalesAdmin || isScopedSalesAdmin) && kind === 'LEAD_IMPORT_ASSIGNED' && description.startsWith('LEAD_IMPORT_DEADLINE_UPDATED:')) {
      const batchId = description.split(':')[1]
      if (batchId) navigate('/dashboard/sales-admin/uploads?batchId=' + encodeURIComponent(batchId))
      return true
    }
    if ((isSalesAdmin || isScopedSalesAdmin) && kind === 'LEAD_IMPORT_COMPLETED') {
      navigate('/dashboard/sales-admin/leads')
      return true
    }
    if ((isSalesAdmin || isScopedSalesAdmin) && kind === 'SALES_CRM_BATCH_REQUEST_UPDATE') {
      navigate('/dashboard/sales-admin/admissions')
      return true
    }
    if ((isSalesAdmin || isScopedSalesAdmin) && kind === 'INSTITUTE_LEAVE') {
      navigate('/dashboard/sales-admin/calendar')
      return true
    }
    return false
  }

  useEffect(() => {
    if (!isOpen) return undefined

    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isStudent || typeof document === 'undefined') return undefined
    const body = document.body
    if (!isOpen) {
      body.classList.remove('student-notification-menu-open')
      return undefined
    }
    const scrollY = window.scrollY
    const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth)
    const previous = {
      overflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
      paddingRight: body.style.paddingRight,
      boxSizing: body.style.boxSizing,
    }
    body.classList.add('student-notification-menu-open')
    body.style.position = 'fixed'
    body.style.top = `-${scrollY}px`
    body.style.width = '100%'
    body.style.boxSizing = 'border-box'
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`
    body.style.overflow = 'hidden'
    return () => {
      body.classList.remove('student-notification-menu-open')
      body.style.overflow = previous.overflow
      body.style.position = previous.position
      body.style.top = previous.top
      body.style.width = previous.width
      body.style.paddingRight = previous.paddingRight
      body.style.boxSizing = previous.boxSizing
      window.scrollTo(0, scrollY)
    }
  }, [isOpen, isStudent])

  return (
    <div
      ref={menuRef}
      className="notification-menu"
      onFocusCapture={() => setIsOpen(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false)
        }
      }}
    >
      <button
        className="icon-chip notification-chip"
        type="button"
        aria-label="Notifications"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
      >
        <Bell size={20} strokeWidth={2.2} aria-hidden="true" focusable="false" />
        {unreadCount > 0 ? <b>{unreadCount}</b> : null}
      </button>

      {isOpen ? (
        <div className="notification-dropdown" role="menu" aria-label="Notifications">
          <div className="notification-dropdown-head">
            <strong>Notifications</strong>
            <div className="notification-dropdown-head-actions">
              {!readOnlyView ? <button type="button" className="notification-mark-read" onClick={markRead} disabled={isRemoteNotifications && unreadCount === 0}>
                {isRemoteNotifications && unreadCount === 0 ? 'All caught up' : 'Mark all as read'}
              </button> : null}
              <button type="button" className="notification-dropdown-close" aria-label="Close notifications" onClick={() => setIsOpen(false)}>
                <X size={17} strokeWidth={2.4} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="notification-dropdown-list">
            {error ? <p role="alert">{error}</p> : null}
            {isRemoteNotifications && !visibleItems.length ? <p>{isSalesAdmin ? 'No unread notifications.' : 'No notifications yet.'}</p> : null}
            {visibleItems.map((item) => {
              const Icon = item.icon
              return (
                <button
                  type="button"
                  key={`${item.title}-${item.time}`}
                  className={`notification-dropdown-item ${item.featured ? 'is-highlighted' : ''}`.trim()}
                  onClick={() => {
                    setIsOpen(false)
                    if (isRemoteNotifications) {
                      if (item.kind === 'incoming-call') {
                        markIncomingCallRead(item.callId)
                        navigate(`/dashboard/sales-admin/calls/${encodeURIComponent(item.callId)}`)
                        return
                      }
                      if (!readOnlyView) void markRead([item.id])
                      openStudentNotification(item)
                    } else navigate(isSalesAdmin ? '/dashboard/sales-admin/notifications' : '/notifications')
                  }}
                >
                  <span className={`notification-badge ${item.tone}`} aria-hidden="true">
                    <Icon size={16} strokeWidth={2.2} aria-hidden="true" focusable="false" />
                  </span>
                  <div className="notification-copy">
                    <p>{item.title}</p>
                    <span>{item.message}</span>
                    {String(item.kind || '').toUpperCase().replaceAll('-', '_') === 'PENDING_STUDENT_ADMISSION_REMINDER' ? <small className="notification-dropdown-action">{item.actionLabel || 'View Pending Admissions'}</small> : null}
                    {String(item.kind || '').toUpperCase().replaceAll('-', '_') === 'SALES_CRM_BATCH_REQUEST_UPDATE' ? <small className="notification-dropdown-action">{item.actionLabel || 'View Request Status'}</small> : null}
                    <small>{item.time}</small>
                  </div>
                </button>
              )
            })}
          </div>

          <button
            className="notification-dropdown-footer"
            type="button"
            onClick={() => {
              setIsOpen(false)
              if (onViewAll) {
                onViewAll()
                return
              }
              navigate(isStudent ? '/student-new-dashboard/notifications' : (isSalesAdmin || isScopedSalesAdmin) ? '/dashboard/sales-admin/notifications' : '/notifications')
            }}
          >
            View all notifications
          </button>
        </div>
      ) : null}
    </div>
  )
}
