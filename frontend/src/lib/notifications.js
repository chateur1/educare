/**
 * notifications.js
 * Lightweight notification store using localStorage.
 * No external service needed — works fully offline.
 */

const KEY = 'educare_notifications'

// ── Types ─────────────────────────────────────────────────────
// level: 'info' | 'warn' | 'danger'
// type:  'session_complete' | 'adhd_flag' | 'dyslexia_flag' | 'confirmation' | 'info'

export function getNotifications() {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') }
  catch { return [] }
}

function save(list) {
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 100)))
  window.dispatchEvent(new CustomEvent('educare:notifications', { detail: list }))
}

export function addNotification({ type, title, body, level = 'info', meta = {} }) {
  const n = {
    id:        (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
    type, title, body, level, meta,
    read:      false,
    createdAt: new Date().toISOString(),
  }
  save([n, ...getNotifications()])
  return n
}

export function markRead(id) {
  save(getNotifications().map(n => n.id === id ? { ...n, read: true } : n))
}

export function markAllRead() {
  save(getNotifications().map(n => ({ ...n, read: true })))
}

export function clearAll() { save([]) }

export function unreadCount() {
  return getNotifications().filter(n => !n.read).length
}

// ── Auto-fire notifications from screening results ────────────
export function notifyFromResult({ childName, adhd, dyslexia, sessionId }) {
  const riskFr = l => ({ low:'Faible', moderate:'Modéré', high:'Élevé' }[l] ?? '—')

  // Always: session complete
  addNotification({
    type:  'session_complete',
    title: `Séance terminée — ${childName}`,
    body:  `TDAH: ${riskFr(adhd?.level)} · Dyslexie: ${riskFr(dyslexia?.level)}`,
    level: (adhd?.level==='high'||dyslexia?.level==='high') ? 'warn' : 'info',
    meta:  { sessionId },
  })

  // High ADHD → doctor alert
  if (adhd?.level === 'high') {
    addNotification({
      type:  'adhd_flag',
      title: `⚠️ TDAH élevé — ${childName}`,
      body:  `Score ${Math.round((adhd.score??0)*100)}% — Confirmation médicale requise.`,
      level: 'danger',
      meta:  { sessionId },
    })
  }

  // High dyslexia
  if (dyslexia?.level === 'high') {
    addNotification({
      type:  'dyslexia_flag',
      title: `📚 Dyslexie élevée — ${childName}`,
      body:  `Score ${Math.round((dyslexia.score??0)*100)}% — Programme lecture recommandé.`,
      level: 'warn',
      meta:  { sessionId },
    })
  }
}
