/**
 * scoring.js
 *
 * Behavioural scoring engine for ADHD and dyslexia early detection.
 * Computes normalised risk scores [0, 1] from task performance data.
 *
 * Modules:
 *   - Phonetic analysis: letter reversal and phoneme substitution detection
 *   - Fuzzy similarity: Levenshtein-based string comparison
 *   - Reaction time analysis: coefficient of variation as impulsivity metric
 *   - Writing analysis: sentence rewriting accuracy scoring
 *
 * Compatible with browser (ES modules) and Node.js.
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
function clamp(v, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v))
}
function riskLevel(score) {
  if (score >= 0.7) return 'high'
  if (score >= 0.3) return 'moderate'
  return 'low'
}

/**
 * Classic dyslexic letter confusions.
 * Based on AFLucas + published phonological dyslexia literature.
 */
const REVERSAL_PAIRS = [
  ['b', 'd'], ['p', 'q'], ['m', 'w'],
  ['n', 'u'], ['s', 'z'], ['f', 't'],
]

const PHONEME_SUBS = {
  // vowel confusions
  'a': ['e', 'o'], 'e': ['a', 'i'], 'i': ['e', 'y'], 'o': ['u', 'a'],
  // consonant confusions
  'c': ['k', 's'], 'k': ['c', 'ck'], 'f': ['ph', 'v'], 'v': ['f', 'b'],
  'g': ['j', 'dg'], 'j': ['g', 'dge'], 'z': ['s', 'se'],
  'th': ['f', 'd'], 'sh': ['ch', 's'], 'ch': ['sh', 'tch'],
}

/**
 * Detects letter reversal errors between typed and correct word.
 * e.g. "dad" vs "bad" → b/d reversal
 */
export function detectReversals(typed, correct) {
  if (!typed || !correct) return { count: 0, pairs: [] }
  const t = typed.toLowerCase().trim()
  const c = correct.toLowerCase().trim()
  if (t === c) return { count: 0, pairs: [] }   // identical = no error
  const found = []

  for (const [a, b] of REVERSAL_PAIRS) {
    const swappedA = c.split(a).join(b)
    const swappedB = c.split(b).join(a)
    if (t === swappedA || t === swappedB) {
      found.push(`${a}↔${b}`)
    }
  }
  return { count: found.length, pairs: found }
}

/**
 * Fuzzy string similarity — inspired by AFLucas fuzzywuzzy usage.
 * Uses Levenshtein distance normalised to [0,1].
 * 1.0 = identical, 0.0 = completely different.
 */
export function stringSimilarity(a = '', b = '') {
  const s = a.toLowerCase().trim()
  const t = b.toLowerCase().trim()
  if (s === t) return 1
  if (!s.length || !t.length) return 0
  let prev = Array.from({ length: t.length + 1 }, (_, j) => j)
  for (let i = 1; i <= s.length; i++) {
    const curr = [i]
    for (let j = 1; j <= t.length; j++) {
      curr[j] = s[i - 1] === t[j - 1]
        ? prev[j - 1]
        : 1 + Math.min(prev[j], curr[j - 1], prev[j - 1])
    }
    prev = curr
  }
  return 1 - prev[t.length] / Math.max(s.length, t.length)
}

/**
 * Classifies a reading error by type.
 * Returns: 'reversal' | 'phonetic' | 'visual' | 'other'
 */
export function classifyError(typed, correct) {
  if (!typed || !correct) return 'other'
  const t = typed.toLowerCase().trim()
  const c = correct.toLowerCase().trim()

  // Reversal
  const rev = detectReversals(t, c)
  if (rev.count > 0) return 'reversal'

  // Phonetic substitution
  for (const [src, targets] of Object.entries(PHONEME_SUBS)) {
    for (const tgt of targets) {
      if (c.includes(src) && t.includes(tgt)) return 'phonetic'
      if (c.includes(tgt) && t.includes(src)) return 'phonetic'
    }
  }

  // Visual similarity (high fuzzy score but wrong)
  const sim = stringSimilarity(t, c)
  if (sim > 0.6) return 'visual'

  return 'other'
}

/**
 * Analyse a full reading session log.
 * log: [{ typed, correct, lat_ms, ok }]
 * Returns extended dyslexia signals.
 */
export function analyseReadingLog(log = []) {
  if (!log.length) return {
    error_rate: 0, avg_latency_ms: 0, hesitation_rate: 0,
    extreme_hesitation_rate: 0,
    reversal_rate: 0, phonetic_error_rate: 0,
    avg_similarity: 1, error_types: {},
  }

  const errors    = log.filter(e => !e.ok)
  const latencies = log.map(e => e.lat_ms ?? 2000)
  const meanLat   = avg(latencies)

  // Extreme hesitation: pause > 3× mean (AFLucas-inspired)
  const extremeHesitations = meanLat > 0
    ? latencies.filter(l => l > 3 * meanLat && l > 3000).length
    : 0

  // Error type breakdown
  const errorTypes = { reversal: 0, phonetic: 0, visual: 0, other: 0 }
  let totalReversals = 0
  let totalPhonetic  = 0
  let totalSimilarity = 0

  for (const entry of errors) {
    const type = classifyError(entry.typed ?? entry.chosen, entry.correct)
    errorTypes[type] = (errorTypes[type] ?? 0) + 1
    if (type === 'reversal') totalReversals++
    if (type === 'phonetic') totalPhonetic++
    totalSimilarity += stringSimilarity(entry.typed ?? entry.chosen ?? '', entry.correct ?? '')
  }

  const n = log.length
  return {
    error_rate:             +(errors.length / n).toFixed(3),
    avg_latency_ms:         Math.round(meanLat),
    hesitation_rate:        +(latencies.filter(l => l > 4000).length / n).toFixed(3),
    extreme_hesitation_rate:+(extremeHesitations / n).toFixed(3),
    reversal_rate:          +(totalReversals / n).toFixed(3),
    phonetic_error_rate:    +(totalPhonetic / n).toFixed(3),
    avg_similarity:         errors.length
      ? +(totalSimilarity / errors.length).toFixed(3)
      : 1,
    error_types: errorTypes,
  }
}

// ─────────────────────────────────────────────────────────────
//  SENTENCE REWRITING SIMILARITY (AFLucas Dyselixa.py concept)
//  Measures how accurately child reproduced a dictated sentence
// ─────────────────────────────────────────────────────────────

/**
 * Score a sentence rewriting attempt.
 * original: the sentence shown
 * typed: what the child typed
 * Returns { similarity, word_error_rate, reversals_found }
 */
export function scoreSentenceRewrite(original = '', typed = '') {
  if (!original || !typed) return { similarity: 0, word_error_rate: 1, reversals_found: [] }

  const origWords  = original.toLowerCase().trim().split(/\s+/)
  const typedWords = typed.toLowerCase().trim().split(/\s+/)
  const maxLen     = Math.max(origWords.length, typedWords.length)

  let wordErrors   = 0
  const reversalsFound = []

  for (let i = 0; i < maxLen; i++) {
    const ow = origWords[i]  ?? ''
    const tw = typedWords[i] ?? ''
    if (ow !== tw) {
      wordErrors++
      const rev = detectReversals(tw, ow)
      if (rev.count > 0) reversalsFound.push(...rev.pairs)
    }
  }

  return {
    similarity:      stringSimilarity(original.toLowerCase(), typed.toLowerCase()),
    word_error_rate: +(wordErrors / maxLen).toFixed(3),
    reversals_found: [...new Set(reversalsFound)],
  }
}

// ─────────────────────────────────────────────────────────────
//  REACTION TIME RHYTHM (AFLucas keyboard monitoring concept)
//  Coefficient of Variation = stddev/mean → impulsivity signal
// ─────────────────────────────────────────────────────────────

/**
 * Compute CV of reaction times.
 * High CV (> 0.5) means very erratic timing → ADHD impulsivity signal.
 */
export function coefficientOfVariation(reaction_times_ms = []) {
  if (reaction_times_ms.length < 3) return 0
  const m = avg(reaction_times_ms)
  if (m === 0) return 0
  return +(stddev(reaction_times_ms) / m).toFixed(3)
}

export function scoreGoNoGo({ false_alarms = 0, misses = 0, reaction_times_ms = [] } = {}) {
  let s = 0; const b = {}
  if (false_alarms > 3 || misses > 3) { s += 0.3; b.impulsivity_errors = true }
  const rt = avg(reaction_times_ms)
  if (rt > 1000)                       { s += 0.2; b.slow_reactions     = true }
  const cv = coefficientOfVariation(reaction_times_ms)
  if (cv > 0.5)                        { s += 0.1; b.erratic_rhythm     = true }

  b.false_alarms = false_alarms
  b.misses       = misses
  b.avg_rt_ms    = Math.round(rt)
  b.cv_rt        = cv
  return { score: clamp(s), breakdown: b }
}

export function scoreMemory({ max_sequence_recalled = 0, mistakes = 0, click_times_ms = [] } = {}) {
  let s = 0; const b = {}
  if (max_sequence_recalled < 3) { s += 0.2; b.low_working_memory = true }
  if (mistakes > 3)              { s += 0.2; b.high_mistake_rate  = true }
  const cv = coefficientOfVariation(click_times_ms)
  if (cv > 0.6)                  { s += 0.05; b.erratic_click_rhythm = true }

  b.max_sequence = max_sequence_recalled
  b.mistakes     = mistakes
  b.avg_click_ms = Math.round(avg(click_times_ms))
  b.cv_clicks    = cv
  return { score: clamp(s), breakdown: b }
}

export function scoreTaskSwitch({ reaction_times_ms = [], errors = 0, task_switch_accuracy = 1 } = {}) {
  let s = 0; const b = {}
  if (task_switch_accuracy < 0.6) { s += 0.2; b.low_flexibility = true }
  const rt = avg(reaction_times_ms)
  if (rt > 1500)                  { s += 0.1; b.slow_switching  = true }

  b.task_switch_accuracy = +task_switch_accuracy.toFixed(2)
  b.errors    = errors
  b.avg_rt_ms = Math.round(rt)
  return { score: clamp(s), breakdown: b }
}

export function scoreADHD(gonogo = {}, memory = {}, taskswitch = {}) {
  const g = scoreGoNoGo(gonogo)
  const m = scoreMemory(memory)
  const t = scoreTaskSwitch(taskswitch)
  const total = clamp(g.score + m.score + t.score)
  return {
    score: +total.toFixed(3),
    level: riskLevel(total),
    breakdown: {
      gonogo:     { score: g.score, ...g.breakdown },
      memory:     { score: m.score, ...m.breakdown },
      taskswitch: { score: t.score, ...t.breakdown },
    },
  }
}

/**
 * Now accepts full reading log OR legacy aggregate stats.
 * Uses phonetic error analysis + extreme hesitation (AFLucas-inspired).
 */
export function scoreDyslexia(data = {}) {
  // If full log provided, analyse it first
  let signals = data
  if (data.log && Array.isArray(data.log)) {
    signals = analyseReadingLog(data.log)
  }

  const {
    error_rate              = 0,
    avg_latency_ms          = 2000,
    hesitation_rate         = 0,
    extreme_hesitation_rate = 0,
    reversal_rate           = 0,
    phonetic_error_rate     = 0,
    avg_similarity          = 1,
    // Writing task signals (sentence rewriting)
    writing_similarity      = 1,    // how well child reproduced sentences
    writing_word_error_rate = 0,    // word error rate in writing
  } = signals

  // Reading signals (40% total)
  let s = clamp(
    error_rate     * 0.25 +   // reading error rate
    hesitation_rate * 0.10 +  // hesitation during reading
    Math.min(avg_latency_ms, 6000) / 6000 * 0.05  // latency (minor weight)
  )

  // Phonetic signals (30% total)
  s += reversal_rate           * 0.15  // b↔d, p↔q inversions
  s += phonetic_error_rate     * 0.10  // phoneme confusions
  s += extreme_hesitation_rate * 0.05  // extreme pauses

  // Writing task signals (25% total) — key dyslexia indicator
  s += (1 - writing_similarity)    * 0.15  // low similarity = hard to reproduce
  s += writing_word_error_rate     * 0.10  // high word errors in writing

  // Error quality (5%)
  s += (1 - avg_similarity)    * 0.05  // how different errors were from correct

  s = clamp(s)

  return {
    score: +s.toFixed(3),
    level: riskLevel(s),
    breakdown: {
      error_rate, avg_latency_ms, hesitation_rate,
      extreme_hesitation_rate, reversal_rate,
      phonetic_error_rate, avg_similarity,
    },
  }
}

export function scoreSentenceTask(rewrites = []) {
  if (!rewrites.length) return { score: 0, level: 'low', breakdown: {} }

  const sims         = rewrites.map(r => r.similarity     ?? 1)
  const werrs        = rewrites.map(r => r.word_error_rate ?? 0)
  const allReversals = rewrites.flatMap(r => r.reversals_found ?? [])

  const avgSim  = avg(sims)
  const avgWer  = avg(werrs)
  const revRate = allReversals.length / Math.max(rewrites.length, 1)

  const s = clamp(
    (1 - avgSim)  * 0.50 +
    avgWer        * 0.30 +
    revRate       * 0.20
  )

  return {
    score: +s.toFixed(3),
    level: riskLevel(s),
    breakdown: {
      avg_similarity:    +avgSim.toFixed(3),
      avg_word_error_rate: +avgWer.toFixed(3),
      reversal_rate:     +revRate.toFixed(3),
      reversals_found:   [...new Set(allReversals)],
    },
  }
}

export function scoreToStars(score) {
  if (score < 0.3) return 3
  if (score < 0.6) return 2
  return 1
}

export function generateDemoHistory(n = 12) {
  const grades = ['CE1','CE2','CM1','CM2']
  const names  = ['Lucas','Sofia','Karim','Emma','Youssef','Léa','Adam','Inès']
  const levels = ['low','moderate','high']
  return Array.from({ length: n }, (_, i) => ({
    id:        `demo-${i}`,
    date:      new Date(Date.now() - i * 172800000).toISOString(),
    childName: names[i % names.length],
    grade:     grades[i % 4],
    adhd: {
      score: Math.random(),
      level: levels[Math.floor(Math.random() * 3)],
      breakdown: {
        gonogo:     { false_alarms: Math.floor(Math.random()*6), misses: Math.floor(Math.random()*5), avg_rt_ms: 500+Math.random()*800, cv_rt: Math.random()*0.8 },
        memory:     { max_sequence: Math.floor(Math.random()*7)+1, mistakes: Math.floor(Math.random()*5) },
        taskswitch: { task_switch_accuracy: Math.random(), errors: Math.floor(Math.random()*4) },
      },
    },
    dyslexia: {
      score: Math.random(),
      level: levels[Math.floor(Math.random() * 3)],
      breakdown: {
        error_rate:           +(Math.random()*0.6).toFixed(2),
        reversal_rate:        +(Math.random()*0.3).toFixed(2),
        phonetic_error_rate:  +(Math.random()*0.2).toFixed(2),
        avg_similarity:       +(0.4+Math.random()*0.6).toFixed(2),
      },
    },
    score: Math.floor(Math.random() * 400) + 100,
    stars: Math.ceil(Math.random() * 3),
    accuracy_pct: Math.floor(Math.random() * 50) + 50,
  }))
}
