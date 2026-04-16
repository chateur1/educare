/**
 * aiService.js
 *
 * Server-side behavioural scoring engine.
 * Processes raw session events and computes ADHD and dyslexia risk scores.
 */

function avg(arr) {
  if (!arr?.length) return 0
  return arr.reduce((a, b) => a + b, 0) / arr.length
}
function stddev(arr) {
  if (arr.length < 2) return 0
  const m = avg(arr)
  return Math.sqrt(arr.reduce((s, v) => s + (v - m) ** 2, 0) / arr.length)
}
function cv(arr) {
  const m = avg(arr)
  return m === 0 ? 0 : stddev(arr) / m
}
function clamp(v, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v))
}
function level(score) {
  if (score >= 0.7) return 'high'
  if (score >= 0.3) return 'moderate'
  return 'low'
}

function scoreGoNoGo({ false_alarms = 0, misses = 0, reaction_times_ms = [] } = {}) {
  let s = 0; const b = {}
  if (false_alarms > 3 || misses > 3) { s += 0.3; b.impulsivity_errors = true }
  const rt = avg(reaction_times_ms)
  if (rt > 1000)                       { s += 0.2; b.slow_reactions     = true }
  const cvRt = cv(reaction_times_ms)
  if (cvRt > 0.5)                      { s += 0.1; b.erratic_rhythm     = true }
  b.false_alarms = false_alarms
  b.misses       = misses
  b.avg_rt_ms    = Math.round(rt)
  b.cv_rt        = +cvRt.toFixed(3)
  return { score: clamp(s), breakdown: b }
}

function scoreMemory({ max_sequence_recalled = 0, mistakes = 0, click_times_ms = [] } = {}) {
  let s = 0; const b = {}
  if (max_sequence_recalled < 3) { s += 0.2; b.low_working_memory = true }
  if (mistakes > 3)               { s += 0.2; b.high_mistake_rate  = true }
  b.max_sequence = max_sequence_recalled
  b.mistakes     = mistakes
  b.avg_click_ms = Math.round(avg(click_times_ms))
  return { score: clamp(s), breakdown: b }
}

function scoreTaskSwitch({ reaction_times_ms = [], errors = 0, task_switch_accuracy = 1 } = {}) {
  let s = 0; const b = {}
  if (task_switch_accuracy < 0.6) { s += 0.2; b.low_flexibility = true }
  const rt = avg(reaction_times_ms)
  if (rt > 1500)                   { s += 0.1; b.slow_switching  = true }
  b.task_switch_accuracy = +task_switch_accuracy.toFixed(2)
  b.errors    = errors
  b.avg_rt_ms = Math.round(rt)
  return { score: clamp(s), breakdown: b }
}

function scoreDyslexia({
  error_rate = 0, avg_latency_ms = 2000, hesitation_rate = 0,
  extreme_hesitation_rate = 0, reversal_rate = 0,
  phonetic_error_rate = 0, avg_similarity = 1,
} = {}) {
  let s = clamp(
    error_rate * 0.35 +
    Math.min(avg_latency_ms, 6000) / 6000 * 0.20 +
    hesitation_rate * 0.15
  )
  s += reversal_rate           * 0.20
  s += phonetic_error_rate     * 0.10
  s += extreme_hesitation_rate * 0.05
  s += (1 - avg_similarity)    * 0.05
  return { score: +clamp(s).toFixed(3), level: level(clamp(s)) }
}

function scoreADHD(gonogo = {}, memory = {}, taskswitch = {}) {
  const g = scoreGoNoGo(gonogo)
  const m = scoreMemory(memory)
  const t = scoreTaskSwitch(taskswitch)
  const total = clamp(g.score + m.score + t.score)
  return {
    score:     +total.toFixed(3),
    level:     level(total),
    breakdown: {
      gonogo:     { score: g.score, ...g.breakdown },
      memory:     { score: m.score, ...m.breakdown },
      taskswitch: { score: t.score, ...t.breakdown },
    },
  }
}

function score(events = [], stats = {}) {
  const byType = {}
  for (const evt of events) {
    if (!byType[evt.type]) byType[evt.type] = []
    const p = typeof evt.payload === 'string' ? JSON.parse(evt.payload) : (evt.payload ?? {})
    byType[evt.type].push(p)
  }

  // Go/No-Go data
  const gonogoData = {
    hits:              (byType['attn_hit']         ?? []).length,
    misses:            (byType['attn_miss']        ?? []).length,
    false_alarms:      (byType['attn_false_click'] ?? []).length,
    reaction_times_ms: (byType['attn_hit']         ?? []).map(e => e.lat_ms ?? 500).filter(Boolean),
  }

  // Memory data
  const memEvents  = byType['mem_correct'] ?? []
  const memErrors  = byType['mem_wrong']   ?? []
  const memoryData = {
    max_sequence_recalled: memEvents.reduce((mx, e) => Math.max(mx, e.sequence_len ?? 0), 0),
    mistakes:              memErrors.length,
    click_times_ms:        [...memEvents, ...memErrors].map(e => e.lat_ms ?? 500).filter(Boolean),
  }

  // Task-switch data
  const swCorrect  = byType['switch_correct'] ?? []
  const swWrong    = byType['switch_wrong']   ?? []
  const swTotal    = swCorrect.length + swWrong.length
  const taskswitchData = {
    reaction_times_ms:    [...swCorrect, ...swWrong].map(e => e.lat_ms ?? 700).filter(Boolean),
    errors:               swWrong.length,
    task_switch_accuracy: swTotal > 0 ? swCorrect.length / swTotal : 1,
  }

  // Reading data (for dyslexia)
  const lecEvents  = byType['lecture'] ?? []
  const lecErrors  = lecEvents.filter(e => !e.ok)
  const lecLats    = lecEvents.map(e => e.lat_ms ?? 2000)
  const meanLat    = avg(lecLats)

  // Writing data (NEW — from TaskWriting, AFLucas-inspired)
  const writeEvents  = byType['writing_result'] ?? []
  const writeRev     = byType['writing_reversal'] ?? []
  const writePhon    = byType['writing_phonetic'] ?? []
  const writeSims    = writeEvents.map(e => e.similarity ?? 1)

  const readingData = {
    error_rate:              lecEvents.length ? lecErrors.length / lecEvents.length : 0,
    avg_latency_ms:          Math.round(meanLat),
    hesitation_rate:         lecEvents.length ? lecLats.filter(l => l > 4000).length / lecEvents.length : 0,
    extreme_hesitation_rate: lecEvents.length ? lecLats.filter(l => l > 3 * meanLat).length / lecEvents.length : 0,
    // Combine reading reversals + writing reversals 
    reversal_rate:           ((byType['lecture_reversal'] ?? []).length / Math.max(lecEvents.length, 1) +
                               writeRev.length / Math.max(writeEvents.length || 1, 1)) / 2,
    phonetic_error_rate:     writePhon.length / Math.max(writeEvents.length || 1, 1),
    avg_similarity:          writeSims.length ? avg(writeSims) : 1,
  }

  const adhd     = scoreADHD(gonogoData, memoryData, taskswitchData)
  const dyslexia = scoreDyslexia(readingData)

  return { adhd, dyslexia, raw: { gonogoData, memoryData, taskswitchData, readingData } }
}

module.exports = { score, scoreADHD, scoreDyslexia, scoreGoNoGo, scoreMemory, scoreTaskSwitch }
