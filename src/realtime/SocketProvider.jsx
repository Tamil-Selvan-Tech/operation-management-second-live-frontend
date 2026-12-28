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

  const isSuperAdminSession = isAuthenticated && role === 'super-admin' && Boolean(session?.token)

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
    if (isSuperAdminSession) {
      connectSuperAdminSocket(session.token)
    } else {
      disconnectSuperAdminSocket()
    }
  }, [isSuperAdminSession, session?.token])

  useEffect(() => subscribeToSuperAdminTokenChanges(({ accessToken }) => {
    if (!isSuperAdminSession) return

    if (accessToken) {
      updateSuperAdminSocketToken(accessToken)
    } else {
      disconnectSuperAdminSocket()
    }
  }), [isSuperAdminSession])

  useEffect(() => () => disconnectSuperAdminSocket(), [])

  const value = useMemo(() => ({
    ...connection,
    isSuperAdminSocket: isSuperAdminSession,
    subscribeEvent: subscribeSocketEvent,
  }), [connection, isSuperAdminSession])

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}

