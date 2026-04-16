import { useState, useRef, useEffect } from 'react'
import { clsx }                        from 'clsx'
import { useNotifications }            from '@/hooks/useNotifications'

const LEVEL_STYLE = {
  danger: 'border-l-4 border-red-400   bg-red-50',
  warn:   'border-l-4 border-yellow-400 bg-yellow-50',
  info:   'border-l-4 border-blue-400  bg-blue-50',
}
const LEVEL_DOT = {
  danger: 'bg-red-500',
  warn:   'bg-yellow-500',
  info:   'bg-blue-500',
}

export default function NotificationBell() {
  const [open, setOpen]     = useState(false)
  const ref                 = useRef(null)
  const { list, unread, read, readAll, clear } = useNotifications()

  // Close on outside click
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="relative p-2 rounded-xl hover:bg-blue-50 transition-colors"
        aria-label={`Notifications${unread > 0 ? ` (${unread} non lues)` : ''}`}
      >
        {/* Bell icon */}
        <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24"
             stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118
               14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0
               10-4 0v.341C7.67 6.165 6 8.388 6
               11v3.159c0 .538-.214 1.055-.595
               1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
        </svg>

        {/* Badge */}
        {unread > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px]
                           bg-red-500 text-white text-xs font-bold rounded-full
                           flex items-center justify-center px-1 animate-pop-in">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-12 w-80 bg-white rounded-2xl
                        shadow-lg border border-gray-100 z-50 animate-slide-up
                        overflow-hidden">

          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3
                          border-b border-gray-100">
            <span className="font-bold text-blue-900">Notifications</span>
            <div className="flex gap-3">
              {unread > 0 && (
                <button onClick={readAll}
                  className="text-xs text-blue-600 font-semibold hover:underline">
                  Tout lire
                </button>
              )}
              {list.length > 0 && (
                <button onClick={clear}
                  className="text-xs text-gray-400 hover:text-red-500 font-semibold">
                  Effacer
                </button>
              )}
            </div>
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto">
            {list.length === 0 ? (
              <div className="px-4 py-8 text-center text-gray-400 text-sm">
                <p className="text-3xl mb-2">🔔</p>
                Aucune notification
              </div>
            ) : list.map(n => (
              <div
                key={n.id}
                onClick={() => read(n.id)}
                className={clsx(
                  'px-4 py-3 cursor-pointer hover:brightness-95 transition-all',
                  LEVEL_STYLE[n.level] ?? LEVEL_STYLE.info,
                  !n.read && 'font-semibold'
                )}
              >
                <div className="flex items-start gap-2">
                  <div className={clsx(
                    'w-2 h-2 rounded-full mt-1.5 shrink-0',
                    n.read ? 'bg-gray-200' : (LEVEL_DOT[n.level] ?? LEVEL_DOT.info)
                  )}/>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 leading-snug">{n.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5 leading-snug">{n.body}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(n.createdAt).toLocaleTimeString('fr-FR',
                        { hour:'2-digit', minute:'2-digit' })}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
