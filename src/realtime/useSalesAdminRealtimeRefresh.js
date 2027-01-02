import { useEffect, useRef } from 'react'

import { SALES_ADMIN_CONNECTION_READY_EVENT } from './socketClient'
import { useSocket } from './socketContext'

// The server publishes only after the notification transaction commits. Do
// not add an arbitrary debounce here; fetch immediately and keep REST as the
// source of truth for the rendered notification list.
const DEFAULT_DELAY = 0

export function useSalesAdminRealtimeRefresh(eventNames, refresh, { reconnect = true, delay = DEFAULT_DELAY } = {}) {
  const { subscribeEvent, isSalesAdminSocket } = useSocket()
  const refreshRef = useRef(refresh)
  const timerRef = useRef(null)
  const eventKey = (Array.isArray(eventNames) ? eventNames : [eventNames]).filter(Boolean).join('|')

  useEffect(() => {
    refreshRef.current = refresh
  }, [refresh])

  useEffect(() => {
    if (!isSalesAdminSocket || typeof refreshRef.current !== 'function') return undefined
    const names = [...new Set(eventKey.split('|').filter(Boolean))]
    if (reconnect) names.push(SALES_ADMIN_CONNECTION_READY_EVENT)
    const schedule = () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null
        void refreshRef.current?.()
      }, delay)
    }
    const unsubscribers = [...new Set(names)].map((name) => subscribeEvent(name, schedule))
    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe?.())
      if (timerRef.current) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [delay, eventKey, isSalesAdminSocket, reconnect, subscribeEvent])
}

