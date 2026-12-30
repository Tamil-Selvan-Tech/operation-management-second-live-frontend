import { useEffect, useMemo, useState } from 'react'

import { useAuth } from '../auth/useAuth'
import {
  connectRealtimeSocket,
  disconnectRealtimeSocket,
  subscribeSocketEvent,
  subscribeSocketState,
  subscribeToSuperAdminTokenChanges,
  BRANCH_ADMIN_CONNECTION_READY_EVENT,
  FACULTY_CONNECTION_READY_EVENT,
  STUDENT_CONNECTION_READY_EVENT,
  SALES_ADMIN_CONNECTION_READY_EVENT,
  SUPER_ADMIN_CONNECTION_READY_EVENT,
  updateRealtimeSocketToken,
} from './socketClient'
import { SocketContext } from './socketContext'

export function SocketProvider({ children }) {
  const { isAuthenticated, role, session } = useAuth()
  const [connection, setConnection] = useState({
    status: 'disconnected',
    socketId: null,
    error: null,
    ready: false,
    readyPayload: null,
  })

  const normalizedRole = String(role || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const isSuperAdminSession = isAuthenticated && normalizedRole === 'superadmin' && Boolean(session?.token)
  const isBranchAdminSession = isAuthenticated && normalizedRole === 'branchadmin' && Boolean(session?.token)
  const isFacultySession = isAuthenticated && normalizedRole === 'faculty' && Boolean(session?.token)
  const isStudentSession = isAuthenticated && normalizedRole === 'student' && Boolean(session?.token)
  const isSalesAdminSession = isAuthenticated && normalizedRole === 'salesadmin' && Boolean(session?.token)
  const isRealtimeSession = isSuperAdminSession || isBranchAdminSession || isFacultySession || isStudentSession || isSalesAdminSession
  const readyEvent = isBranchAdminSession
    ? BRANCH_ADMIN_CONNECTION_READY_EVENT
    : isFacultySession
      ? FACULTY_CONNECTION_READY_EVENT
      : isStudentSession
        ? STUDENT_CONNECTION_READY_EVENT
      : isSalesAdminSession
        ? SALES_ADMIN_CONNECTION_READY_EVENT
        : SUPER_ADMIN_CONNECTION_READY_EVENT

  useEffect(() => subscribeSocketState((nextState) => {
    setConnection((current) => ({
      ...current,
      ...nextState,
      ready: ['connecting', 'disconnected', 'auth-error'].includes(nextState.status) ? false : current.ready,
    }))
  }), [])

  useEffect(() => subscribeSocketEvent(readyEvent, (payload) => {
    setConnection((current) => ({ ...current, status: 'connected', ready: true, readyPayload: payload, error: null }))
  }), [readyEvent])

  useEffect(() => {
    if (isRealtimeSession) connectRealtimeSocket(session.token)
    else disconnectRealtimeSocket()
  }, [isRealtimeSession, session?.token])

  useEffect(() => subscribeToSuperAdminTokenChanges(({ accessToken }) => {
    if (!isRealtimeSession) return
    if (accessToken) updateRealtimeSocketToken(accessToken)
    else disconnectRealtimeSocket()
  }), [isRealtimeSession])

  useEffect(() => () => disconnectRealtimeSocket(), [])

  const value = useMemo(() => ({
    ...connection,
    isSuperAdminSocket: isSuperAdminSession,
    isBranchAdminSocket: isBranchAdminSession,
    isFacultySocket: isFacultySession,
    isStudentSocket: isStudentSession,
    isSalesAdminSocket: isSalesAdminSession,
    isRealtimeSocket: isRealtimeSession,
    subscribeEvent: subscribeSocketEvent,
  }), [connection, isSuperAdminSession, isBranchAdminSession, isFacultySession, isStudentSession, isSalesAdminSession, isRealtimeSession])

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}
