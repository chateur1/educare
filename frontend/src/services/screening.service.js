import api from './api'

// FIX: safe JSON parse helper — corrupt localStorage won't crash the app
function safeParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    console.warn(`[storage] corrupt data for key "${key}", resetting`)
    localStorage.removeItem(key)
    return fallback
  }
}

export const screeningService = {
  startSession:  (childInfo) => api.post('/screening/start', childInfo),
  saveEvents:    (sessionId, events) => api.post(`/screening/${sessionId}/events`, { events }),
  complete:      (sessionId, stats)  => api.post(`/screening/${sessionId}/complete`, stats),
  getReport:     (sessionId)         => api.get(`/screening/${sessionId}/report`),
  getHistory:    (childId)           => api.get(`/screening/history/${childId}`),

  saveEventsLocal(sessionId, events) {
    const key  = `educare_events_${sessionId}`
    const prev = safeParse(key, [])
    localStorage.setItem(key, JSON.stringify([...prev, ...events]))
  },

  getEventsLocal(sessionId) {
    return safeParse(`educare_events_${sessionId}`, [])
  },

  saveResultLocal(result) {
    const history = safeParse('educare_history', [])
    localStorage.setItem('educare_history', JSON.stringify([result, ...history].slice(0, 50)))
  },

  getHistoryLocal() {
    return safeParse('educare_history', [])
  },
}
