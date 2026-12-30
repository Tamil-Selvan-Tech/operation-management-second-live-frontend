import { useEffect, useRef } from 'react'
import { useSocket } from './socketContext'
import { SUPER_ADMIN_CONNECTION_READY_EVENT } from './socketClient'

export function useFacultyRealtimeRefresh(eventNames, refresh, { reconnect = true, delay = 50 } = {}) {
  const { subscribeEvent, isFacultySocket } = useSocket()
  const refreshRef = useRef(refresh)
  useEffect(() => { refreshRef.current = refresh }, [refresh])
  const eventKey = (Array.isArray(eventNames) ? eventNames : [eventNames]).filter(Boolean).join('|')
  useEffect(() => {
    if (!isFacultySocket) return undefined
    let timerId = null
    const schedule = (payload, eventName) => {
      if (timerId) window.clearTimeout(timerId)
      timerId = window.setTimeout(() => { timerId = null; void refreshRef.current?.(eventName, payload) }, delay)
    }
    const names = [...new Set([...eventKey.split('|').filter(Boolean), ...(reconnect ? [SUPER_ADMIN_CONNECTION_READY_EVENT] : [])])]
    const unsubscribe = names.map((name) => subscribeEvent(name, (payload) => schedule(payload, name)))
    return () => { if (timerId) window.clearTimeout(timerId); unsubscribe.forEach((remove) => remove?.()) }
  }, [delay, eventKey, reconnect, subscribeEvent, isFacultySocket])
}
