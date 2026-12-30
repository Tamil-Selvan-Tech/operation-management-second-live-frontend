import { useEffect, useRef } from 'react'
import { useSocket } from './socketContext'
import { SUPER_ADMIN_CONNECTION_READY_EVENT } from './dashboardEvents'

export function useSuperAdminModuleRefresh(eventNames, refresh, { reconnect = true, delay = 50 } = {}) {
  const { subscribeEvent } = useSocket()
  const refreshRef = useRef(refresh)
  useEffect(() => {
    refreshRef.current = refresh
  }, [refresh])
  const eventKey = (Array.isArray(eventNames) ? eventNames : [eventNames]).filter(Boolean).join('|')

  useEffect(() => {
    let timerId = null
    const schedule = () => {
      if (timerId) window.clearTimeout(timerId)
      timerId = window.setTimeout(() => {
        timerId = null
        void refreshRef.current?.()
      }, delay)
    }
    const names = [...new Set([...eventKey.split('|').filter(Boolean), ...(reconnect ? [SUPER_ADMIN_CONNECTION_READY_EVENT] : [])])]
    const unsubscribe = names.map((eventName) => subscribeEvent(eventName, schedule))
    return () => {
      if (timerId) window.clearTimeout(timerId)
      unsubscribe.forEach((remove) => remove?.())
    }
  }, [delay, eventKey, reconnect, subscribeEvent])
}
