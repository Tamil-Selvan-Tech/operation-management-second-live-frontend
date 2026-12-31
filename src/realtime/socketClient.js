import { io } from 'socket.io-client'

import { API_BASE_URL, subscribeAuthTokenChanges } from '../services/apiClient'

export const SUPER_ADMIN_CONNECTION_READY_EVENT = 'super-admin:connection-ready'
export const BRANCH_ADMIN_CONNECTION_READY_EVENT = 'branch-admin:connection-ready'
export const FACULTY_CONNECTION_READY_EVENT = 'faculty:connection-ready'
export const STUDENT_CONNECTION_READY_EVENT = 'student:connection-ready'
export const SALES_ADMIN_CONNECTION_READY_EVENT = 'sales-admin:connection-ready'

function getSocketUrl() {
  const configuredApiUrl = String(API_BASE_URL || '').trim()
  if (configuredApiUrl) {
    try { return new URL(configuredApiUrl).origin } catch { /* use browser origin */ }
  }
  return typeof window !== 'undefined' ? window.location.origin : ''
}

const stateListeners = new Set()
const eventListeners = new Map()
const socketEventHandlers = new Map()
let socket = null
let activeToken = null

function notifyState(state) { stateListeners.forEach((listener) => listener(state)) }
function notifyEvent(eventName, payload) { eventListeners.get(eventName)?.forEach((listener) => listener(payload)) }

function bindSocketEvent(targetSocket, eventName) {
  if (socketEventHandlers.has(eventName)) return
  const handler = (payload) => notifyEvent(eventName, payload)
  socketEventHandlers.set(eventName, handler)
  targetSocket.on(eventName, handler)
}

function unbindSocketEvent(eventName) {
  const handler = socketEventHandlers.get(eventName)
  if (!handler) return
  socket?.off(eventName, handler)
  socketEventHandlers.delete(eventName)
}

function createSocket(token) {
  const nextSocket = io(getSocketUrl(), {
    autoConnect: false,
    auth: { token },
    withCredentials: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
    timeout: 20000,
    pingInterval: 25000,
    pingTimeout: 60000,
  })
  nextSocket.on('connect', () => notifyState({ status: 'connected', socketId: nextSocket.id, error: null }))
  nextSocket.on('disconnect', (reason) => notifyState({ status: 'disconnected', socketId: null, reason, error: null }))
  nextSocket.on('connect_error', (error) => {
    const isAuthenticationError = error?.data?.code === 'SOCKET_AUTH_FAILED'
    notifyState({ status: isAuthenticationError ? 'auth-error' : 'error', socketId: null, error })
    if (isAuthenticationError) nextSocket.disconnect()
  })
  eventListeners.forEach((_listeners, eventName) => bindSocketEvent(nextSocket, eventName))
  return nextSocket
}

export function connectSuperAdminSocket(token) {
  const nextToken = String(token || '').trim()
  if (!nextToken) return null
  if (!socket) {
    socket = createSocket(nextToken)
    activeToken = nextToken
    notifyState({ status: 'connecting', socketId: null, error: null })
    socket.connect()
    return socket
  }
  if (activeToken !== nextToken) {
    activeToken = nextToken
    socket.auth = { token: nextToken }
    socket.disconnect()
    notifyState({ status: 'connecting', socketId: null, error: null })
    socket.connect()
  }
  return socket
}

export const connectRealtimeSocket = connectSuperAdminSocket

export function disconnectSuperAdminSocket() {
  activeToken = null
  if (!socket) return
  socket.disconnect()
  socket.removeAllListeners()
  socketEventHandlers.clear()
  socket = null
  notifyState({ status: 'disconnected', socketId: null, error: null })
}

export const disconnectRealtimeSocket = disconnectSuperAdminSocket

export function subscribeSocketState(listener) {
  stateListeners.add(listener)
  return () => stateListeners.delete(listener)
}

export function subscribeSocketEvent(eventName, listener) {
  const normalizedEventName = String(eventName || '').trim()
  if (!normalizedEventName || typeof listener !== 'function') return () => {}
  if (!eventListeners.has(normalizedEventName)) eventListeners.set(normalizedEventName, new Set())
  eventListeners.get(normalizedEventName).add(listener)
  if (socket) bindSocketEvent(socket, normalizedEventName)
  return () => {
    const listeners = eventListeners.get(normalizedEventName)
    listeners?.delete(listener)
    if (listeners?.size === 0) {
      eventListeners.delete(normalizedEventName)
      unbindSocketEvent(normalizedEventName)
    }
  }
}

export function updateSuperAdminSocketToken(token) {
  const nextToken = String(token || '').trim()
  if (!nextToken) return disconnectSuperAdminSocket()
  connectSuperAdminSocket(nextToken)
}

export const updateRealtimeSocketToken = updateSuperAdminSocketToken
export const subscribeToSuperAdminTokenChanges = subscribeAuthTokenChanges
