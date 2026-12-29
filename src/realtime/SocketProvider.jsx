import { useEffect, useMemo, useState } from 'react'

import { useAuth } from '../auth/useAuth'
import {
  connectSuperAdminSocket,
  disconnectSuperAdminSocket,
  subscribeSocketEvent,
  subscribeSocketState,
  subscribeToSuperAdminTokenChanges,
  SUPER_ADMIN_CONNECTION_READY_EVENT,
  updateSuperAdminSocketToken,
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
  const isFacultySession = isAuthenticated && normalizedRole === 'faculty' && Boolean(session?.token)
  const isRealtimeSession = isSuperAdminSession || isFacultySession

  useEffect(() => subscribeSocketState((nextState) => {
    setConnection((current) => ({
      ...current,
      ...nextState,
      ready: ['connecting', 'disconnected', 'auth-error'].includes(nextState.status)
        ? false
        : current.ready,
    }))
  }), [])

  useEffect(() => subscribeSocketEvent(SUPER_ADMIN_CONNECTION_READY_EVENT, (payload) => {
    setConnection((current) => ({
      ...current,
      status: 'connected',
      ready: true,
      readyPayload: payload,
      error: null,
    }))
  }), [])

  useEffect(() => {
    if (isRealtimeSession) {
      connectSuperAdminSocket(session.token)
    } else {
      disconnectSuperAdminSocket()
    }
  }, [isRealtimeSession, session?.token])

  useEffect(() => subscribeToSuperAdminTokenChanges(({ accessToken }) => {
    if (!isRealtimeSession) return

    if (accessToken) {
      updateSuperAdminSocketToken(accessToken)
    } else {
      disconnectSuperAdminSocket()
    }
  }), [isRealtimeSession])

  useEffect(() => () => disconnectSuperAdminSocket(), [])

  const value = useMemo(() => ({
    ...connection,
    isSuperAdminSocket: isSuperAdminSession,
    isFacultySocket: isFacultySession,
    isRealtimeSocket: isRealtimeSession,
    subscribeEvent: subscribeSocketEvent,
  }), [connection, isSuperAdminSession, isFacultySession, isRealtimeSession])

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}

