import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bell, BookOpen, CalendarDays, CheckCheck, ChevronDown, CircleUserRound, CreditCard, ExternalLink, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, UserRound, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { request } from '../services/apiClient'
import { NotificationBell } from '../components/NotificationBell'
import { PaginationBar } from '../components/PaginationBar'
import { unwrapNotifications } from '../services/notificationService'
import { useSocket } from '../realtime/socketContext'
import { STUDENT_CONNECTION_READY_EVENT } from '../realtime/socketClient'
import '../styles/StudentNewDashboardPage.css'
import '../styles/StudentNotificationsPage.css'

const formatAcademicNotification = (message) => String(message || '').replace(/from (\d{1,2}):(\d{2}) to (\d{1,2}):(\d{2})/g, (_, startHour, startMinute, endHour, endMinute) => { const format = (hour, minute) => `${String(Number(hour) % 12 || 12).padStart(2, '0')}:${minute} ${Number(hour) >= 12 ? 'PM' : 'AM'}`; return `from ${format(startHour, startMinute)} to ${format(endHour, endMinute)}` })

const notificationCategory = (item) => {
  const kind = String(item?.kind || '').toUpperCase().replaceAll('-', '_')
  if (kind === 'STUDENT_DISCONTINUATION' || String(item?.requestDescription || '').toUpperCase().startsWith('DISCONTINUATION_')) return { label: 'Discontinuation', color: 'red' }
  if (kind.includes('LEAVE')) return { label: 'Leave Update', color: 'amber' }
  if (kind.includes('ATTENDANCE')) return { label: 'Attendance Update', color: 'green' }
  return { label: 'Student Update', color: 'blue' }
}

const formatNotificationDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }).format(date)
}

function StudentNotificationSkeleton() {
  return <div className="student-sales-notification-skeleton" aria-label="Loading notifications" aria-busy="true">
    {Array.from({ length: 5 }, (_, index) => <div key={index}><i /><span><i /><i /><i /><b /><em /></span><i /></div>)}
  </div>
}

export function StudentNotificationsPage() {
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const { subscribeEvent } = useSocket()
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try { return window.localStorage.getItem('cispro.student-sidebar-collapsed') === 'true' } catch { return false }
  })
  const [isExamsExpanded, setIsExamsExpanded] = useState(false)
  const [items, setItems] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [filter, setFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('last7')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [sortOrder, setSortOrder] = useState('newest')
  const [markingAllRead, setMarkingAllRead] = useState(false)
  const [notificationPage, setNotificationPage] = useState(1)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false)

  useEffect(() => {
    try { window.localStorage.setItem('cispro.student-sidebar-collapsed', String(isSidebarCollapsed)) } catch { /* Ignore storage failures. */ }
  }, [isSidebarCollapsed])

  const handleLogout = () => {
    setIsLogoutModalOpen(true)
  }

  const handleLogoutCancel = () => {
    setIsLogoutModalOpen(false)
  }

  const handleLogoutConfirm = async () => {
    setIsLogoutModalOpen(false)
    try { window.sessionStorage.removeItem('cispro.student-session') } catch { /* Ignore storage errors. */ }
    await signOut()
    navigate('/login', { replace: true })
  }

  const load = useCallback(async () => {
    try {
      const response = await request('/notifications?limit=100&page=1')
      const body = unwrapNotifications(response)
      setItems(body.data)
      setUnreadCount(Number(body.meta?.unreadCount || 0))
      setError('')
    } catch (err) {
      setError(err.message || 'Unable to load notifications')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(load)
    const timer = setInterval(load, 30000)
    window.addEventListener('focus', load)
    window.addEventListener('institute-leave-updated', load)
    const applyRealtimeNotification = (payload) => {
      const incoming = payload?.notification || payload
      if (incoming?.id) {
        setItems((current) => {
          const existingIndex = current.findIndex((item) => item.id === incoming.id)
          if (existingIndex < 0) return [incoming, ...current]
          const next = [...current]
          next[existingIndex] = { ...next[existingIndex], ...incoming }
          return next
        })
      }
      // Reconcile from PostgreSQL after the immediate socket update. This also
      // handles discontinuation status events that only contain requestId/status.
      void load()
    }
    const unsubscribeCreated = subscribeEvent('notification.created', applyRealtimeNotification)
    const unsubscribeUpdated = subscribeEvent('notification.updated', applyRealtimeNotification)
    const unsubscribeDiscontinuation = subscribeEvent('student.discontinuation.updated', applyRealtimeNotification)
    const unsubscribeReady = subscribeEvent(STUDENT_CONNECTION_READY_EVENT, load)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', load)
      window.removeEventListener('institute-leave-updated', load)
      unsubscribeCreated?.()
      unsubscribeUpdated?.()
      unsubscribeDiscontinuation?.()
      unsubscribeReady?.()
    }
  }, [load, subscribeEvent])

  const visibleItems = useMemo(() => {
    const now = new Date()
    const startOfDay = (value) => new Date(value.getFullYear(), value.getMonth(), value.getDate())
    const today = startOfDay(now)
    const itemDate = (item) => new Date(item.createdAt || item.updatedAt || 0)
    const dateMatches = (item) => {
      const date = itemDate(item)
      if (Number.isNaN(date.getTime())) return false
      if (dateFilter === 'all') return true
      if (dateFilter === 'today') return date >= today
      if (dateFilter === 'yesterday') {
        const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1)
        return date >= yesterday && date < today
      }
      if (dateFilter === 'last7') { const start = new Date(today); start.setDate(start.getDate() - 6); return date >= start }
      if (dateFilter === 'month') return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
      if (dateFilter === 'custom') {
        const start = customStart ? new Date(`${customStart}T00:00:00`) : null
        const end = customEnd ? new Date(`${customEnd}T23:59:59.999`) : null
        return (!start || date >= start) && (!end || date <= end)
      }
      return true
    }
    return items.filter((item) => {
    return (filter === 'all' || (filter === 'unread' ? !item.read : item.read))
      && dateMatches(item)
    }).sort((a, b) => {
      const difference = new Date(a.createdAt || a.updatedAt || 0) - new Date(b.createdAt || b.updatedAt || 0)
      return sortOrder === 'oldest' ? difference : -difference
    })
  }, [customEnd, customStart, dateFilter, filter, items, sortOrder])

  const notificationsPerPage = 10
  const notificationTotalPages = Math.max(1, Math.ceil(visibleItems.length / notificationsPerPage))
  const safeNotificationPage = Math.min(notificationPage, notificationTotalPages)
  const paginatedItems = useMemo(
    () => visibleItems.slice(
      (safeNotificationPage - 1) * notificationsPerPage,
      safeNotificationPage * notificationsPerPage,
    ),
    [safeNotificationPage, visibleItems],
  )


  const markAllRead = async () => {
    if (markingAllRead || !unreadCount) return
    setMarkingAllRead(true)
    try {
      await request('/notifications/mark-read', {
        method: 'PATCH',
        body: JSON.stringify({ notificationIds: items.map((item) => item.id) }),
      })
      await load()
    } catch (err) { setError(err.message || 'Unable to update notifications') } finally { setMarkingAllRead(false) }
  }

  const openNotification = async (item) => {
    try {
      await request('/notifications/mark-read', {
        method: 'PATCH',
        body: JSON.stringify({ notificationIds: [item.id] }),
      })
    } catch (err) {
      setError(err.message || 'Unable to update notification')
    }

    const kind = String(item?.kind || '').toUpperCase()
    const description = String(item?.requestDescription || '').toUpperCase()
    if (kind === 'STUDENT_DISCONTINUATION' || description.startsWith('DISCONTINUATION_')) {
      navigate('/student-new-dashboard?section=profile&open=discontinuation')
      return
    }
  }

  return <div className={`student-notifications-layout student-new-shell ${isSidebarCollapsed ? 'is-sidebar-collapsed' : ''}`.trim()}>
    {isMobileSidebarOpen ? <button type="button" className="student-new-sidebar-backdrop" aria-label="Close navigation menu" onClick={() => setIsMobileSidebarOpen(false)} /> : null}
    <aside className={`student-new-sidebar ${isMobileSidebarOpen ? 'is-open' : ''} ${isSidebarCollapsed ? 'is-sidebar-collapsed' : ''}`.trim()} aria-label="Student navigation">
      <div className="student-new-sidebar-brand">
        <img className="student-new-sidebar-brand-logo" src="/logo1.png" alt="CISPRO logo" />
        <button type="button" className="student-new-sidebar-collapse-toggle" data-tooltip={isSidebarCollapsed ? 'Expand menu' : 'Collapse menu'} aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setIsSidebarCollapsed((current) => !current)}>
          {isSidebarCollapsed ? <PanelLeftOpen size={19} strokeWidth={2.3} /> : <PanelLeftClose size={19} strokeWidth={2.3} />}
        </button>
        <button type="button" className="student-new-sidebar-close" aria-label="Close navigation menu" onClick={() => setIsMobileSidebarOpen(false)}><X size={18} strokeWidth={2.6} /></button>
      </div>
      <nav className="student-new-sidebar-nav">
        <div className="student-new-sidebar-section">
          <span className="student-new-sidebar-section-label">MAIN</span>
          <button type="button" className="student-new-sidebar-item" data-tooltip="Dashboard" onClick={() => navigate('/student-new-dashboard')}><span className="student-new-sidebar-icon"><LayoutDashboard size={18} strokeWidth={2.2} /></span><span>Dashboard</span></button>
        </div>
        <div className="student-new-sidebar-section">
          <span className="student-new-sidebar-section-label">STUDENT</span>
          <button type="button" className="student-new-sidebar-item" data-tooltip="My Profile" onClick={() => navigate('/student-new-dashboard')}><span className="student-new-sidebar-icon"><UserRound size={18} strokeWidth={2.2} /></span><span>My Profile</span></button>
          <button type="button" className="student-new-sidebar-item" data-tooltip="Course" onClick={() => navigate('/student-new-dashboard')}><span className="student-new-sidebar-icon"><BookOpen size={18} strokeWidth={2.2} /></span><span>Course</span></button>
          <button type="button" className="student-new-sidebar-item" data-tooltip="Calendar" onClick={() => navigate('/student-new-dashboard')}><span className="student-new-sidebar-icon"><CalendarDays size={18} strokeWidth={2.2} /></span><span>Calendar</span></button>
          <button type="button" className="student-new-sidebar-item" data-tooltip="Fees & Payments" onClick={() => navigate('/student-new-dashboard')}><span className="student-new-sidebar-icon"><CreditCard size={18} strokeWidth={2.2} /></span><span>Fees &amp; Payments</span></button>
          <button type="button" className="student-new-sidebar-item" data-tooltip="Leave Management" onClick={() => navigate('/student-new-dashboard/leave-management')}><span className="student-new-sidebar-icon"><CalendarDays size={18} strokeWidth={2.2} /></span><span>Leave Management</span></button>
          <button type="button" className="student-new-sidebar-item" data-tooltip="Exams & Results" aria-expanded={isExamsExpanded} onClick={() => setIsExamsExpanded((current) => !current)}><span className="student-new-sidebar-icon"><BookOpen size={18} strokeWidth={2.2} /></span><span>Exams &amp; Results</span><ChevronDown className={`student-new-sidebar-chevron ${isExamsExpanded ? 'is-expanded' : ''}`.trim()} size={16} strokeWidth={2.2} aria-hidden="true" /></button>
          {isExamsExpanded ? <div className="student-new-sidebar-subnav"><button type="button" onClick={() => navigate('/student-new-dashboard/exams?tab=tests')}>Tests</button><button type="button" onClick={() => navigate('/student-new-dashboard/exams?tab=assessments')}>Assessments</button><button type="button" onClick={() => navigate('/student-new-dashboard/exams?tab=reports')}>Reports</button></div> : null}
          <button type="button" className="student-new-sidebar-item is-active" data-tooltip="Notifications" aria-current="page"><span className="student-new-sidebar-icon"><Bell size={18} strokeWidth={2.2} /></span><span>Notifications</span></button>
        </div>
      </nav>
      <div className="student-new-sidebar-footer"><div className="student-new-sidebar-profile-card"><span className="student-new-sidebar-user-avatar"><CircleUserRound size={28} strokeWidth={1.9} /><span className="student-new-sidebar-user-status" /></span><div className="student-new-sidebar-profile-copy"><strong>Student</strong><span>Student Profile</span></div><button type="button" className="student-new-sidebar-logout-button" aria-label="Logout" onClick={handleLogout}><LogOut size={21} strokeWidth={2.15} /></button></div></div>
    </aside>
    <main className="student-notifications-page student-new-main">
      <header className="student-notifications-topbar">
        <button type="button" className="student-new-sidebar-toggle" aria-label="Open navigation menu" aria-expanded={isMobileSidebarOpen} onClick={() => setIsMobileSidebarOpen(true)}><Menu size={20} strokeWidth={2.4} /></button>
        <h2>Student Dashboard</h2>
        <div className="student-notifications-topbar-profile"><NotificationBell /><span className="student-notifications-avatar"><CircleUserRound size={28} /></span><div><strong>{user?.fullName || user?.name || 'Student'}</strong><small>Student</small></div></div>
      </header>
    <header className="student-notifications-header">
      <div><h1>Notifications</h1><p>Manage your follow-up reminders and Sales CRM updates.</p></div>
      <div className="student-notification-summary"><span><small>Total</small><strong>{items.length.toLocaleString('en-IN')}</strong></span><span><small>Unread</small><strong>{unreadCount.toLocaleString('en-IN')}</strong></span></div>
    </header>
    <div className="student-notification-date-filters" aria-label="Filter notifications by date">
      {[['today', 'Today'], ['yesterday', 'Yesterday'], ['last7', 'Last 7 Days'], ['month', 'This Month'], ['custom', 'Custom Range']].map(([value, label]) => <button type="button" key={value} className={dateFilter === value ? 'is-active' : ''} onClick={() => setDateFilter(value)}>{label}</button>)}
    </div>
    {dateFilter === 'custom' ? <div className="student-notification-custom-range"><label>Start date<input type="date" value={customStart} onChange={(event) => setCustomStart(event.target.value)} /></label><label>End date<input type="date" value={customEnd} onChange={(event) => setCustomEnd(event.target.value)} /></label></div> : null}
    <div className="student-notification-toolbar">
      <div className="student-notification-filters" aria-label="Filter notifications"><button type="button" className={filter === 'all' ? 'is-active' : ''} onClick={() => { setNotificationPage(1); setFilter('all') }}>All</button><button type="button" className={filter === 'unread' ? 'is-active' : ''} onClick={() => { setNotificationPage(1); setFilter('unread') }}>Unread</button><button type="button" className={filter === 'read' ? 'is-active' : ''} onClick={() => { setNotificationPage(1); setFilter('read') }}>Read</button></div>
      <div className="student-notification-toolbar-actions"><label className="student-notification-sort">Sort<select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}><option value="newest">Newest First</option><option value="oldest">Oldest First</option></select></label><button type="button" className="student-notifications-mark-all" onClick={markAllRead} disabled={!unreadCount || markingAllRead}><CheckCheck size={16} /> {markingAllRead ? 'Marking...' : 'Mark all as read'}</button></div>
    </div>
    {error ? <p className="student-notifications-error" role="alert">{error}</p> : null}
    <section className="student-notification-list" aria-label="All notifications">
      {loading ? <StudentNotificationSkeleton /> : null}
      {!loading && !visibleItems.length ? <div className="student-notifications-empty"><Bell size={27} aria-hidden="true" /><strong>No notifications found</strong></div> : null}
      {!loading ? paginatedItems.map((item) => { const category = notificationCategory(item); return <button type="button" key={item.id} className={`student-sales-notification-card${item.read ? '' : ' is-unread'}`} onClick={() => void openNotification(item)}><span className={`student-sales-notification-icon is-${category.color}`}><Bell size={18} strokeWidth={2} /></span><div className="student-sales-notification-copy"><div className="student-sales-notification-title-row"><h3>{item.title || 'Student notification'}</h3><span className={`student-sales-notification-state${item.read ? '' : ' is-unread'}`}>{item.read ? 'Read' : 'Unread'}</span>{!item.read ? <span className="student-sales-notification-dot" aria-label="Unread notification" /> : null}</div><p>{formatAcademicNotification(item.message)}</p><div className="student-sales-notification-card-footer"><span className={`student-sales-notification-category is-${category.color}`}>{category.label}</span><span className="student-sales-notification-view">{String(item.kind || '').toUpperCase() === 'STUDENT_DISCONTINUATION' ? 'Open discontinuation request' : 'View notification'} <ExternalLink size={14} /></span></div></div><time className="student-sales-notification-created" dateTime={item.createdAt || undefined}>{formatNotificationDate(item.createdAt)}</time></button> }) : null}
    </section>
    {visibleItems.length > notificationsPerPage ? (
      <PaginationBar
        className="notifications-page-pagination"
        currentPage={safeNotificationPage}
        totalPages={notificationTotalPages}
        onPageChange={setNotificationPage}
        label="Notification pagination"
        previousLabel="Previous"
        nextLabel="Next"
        summaryText={['Showing', (safeNotificationPage - 1) * notificationsPerPage + 1, '–', Math.min(safeNotificationPage * notificationsPerPage, visibleItems.length), 'of', visibleItems.length].join(' ')}
      />
    ) : null}
    </main>
    {isLogoutModalOpen ? <div className="student-new-logout-overlay" role="presentation">
      <div className="student-new-logout-modal" role="dialog" aria-modal="true" aria-labelledby="student-notifications-logout-title" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="student-new-logout-close" aria-label="Close logout confirmation" onClick={handleLogoutCancel}><X size={22} strokeWidth={2} /></button>
        <div className="student-new-logout-content"><h2 id="student-notifications-logout-title">Are you sure you want<br />to logout?</h2></div>
        <div className="student-new-logout-actions">
          <button type="button" className="student-new-logout-cancel" onClick={handleLogoutCancel}>Cancel</button>
          <button type="button" className="student-new-logout-confirm" onClick={handleLogoutConfirm}>Logout</button>
        </div>
      </div>
    </div> : null}
  </div>
}
