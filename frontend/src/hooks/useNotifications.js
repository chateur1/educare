import { useState, useEffect, useCallback } from 'react'
import {
  getNotifications, markRead, markAllRead,
  clearAll, unreadCount,
} from '@/lib/notifications'

export function useNotifications() {
  const [list,   setList]   = useState(getNotifications)
  const [unread, setUnread] = useState(unreadCount)

  useEffect(() => {
    const handler = (e) => {
      setList(e.detail)
      setUnread(e.detail.filter(n => !n.read).length)
    }
    window.addEventListener('educare:notifications', handler)
    return () => window.removeEventListener('educare:notifications', handler)
  }, [])

  const read    = useCallback((id) => markRead(id), [])
  const readAll = useCallback(() => markAllRead(), [])
  const clear   = useCallback(() => clearAll(), [])

  return { list, unread, read, readAll, clear }
}
