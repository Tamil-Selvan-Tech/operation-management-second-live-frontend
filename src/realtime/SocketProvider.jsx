import { useEffect, useMemo, useState } from 'react'

import { useAuth } from '../auth/useAuth'
import {
  connectRealtimeSocket,
  disconnectRealtimeSocket,
  subscribeSocketEvent,
  subscribeSocketState,
  subscribeToSuperAdminTokenChanges,
  BRANCH_ADMIN_CONNECTION_READY_EVENT,
  SUPER_ADMIN_CONNECTION_READY_EVENT,
  updateRealtimeSocketToken,
} from './socketClient'
import { SocketContext } from './socketContext'

export function SocketProvider({ children }) {
  const { isAuthenticated, role, session } = useAuth()
  const [connection, setConnection] = useState({ status: 'disconnected', socketId: null, error: null, ready: false, readyPayload: null })
  const normalizedRole = String(role || '').toLowerCase()
  const isRealtimeSession = isAuthenticated && ['super-admin', 'branch-admin'].includes(normalizedRole) && Boolean(session?.token)
  const readyEvent = normalizedRole === 'branch-admin' ? BRANCH_ADMIN_CONNECTION_READY_EVENT : SUPER_ADMIN_CONNECTION_READY_EVENT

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
    isSuperAdminSocket: isRealtimeSession && normalizedRole === 'super-admin',
    isBranchAdminSocket: isRealtimeSession && normalizedRole === 'branch-admin',
    subscribeEvent: subscribeSocketEvent,
  }), [connection, isRealtimeSession, normalizedRole])

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}
