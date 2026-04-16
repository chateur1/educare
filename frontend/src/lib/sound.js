/**
 * sound.js — Web Audio API sound effects
 * No external files needed. Pure oscillator synthesis.
 * Respects the 'educare_sounds' localStorage setting.
 */

let ctx = null

function getCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)() }
    catch {}
  }
  return ctx
}

function isSoundOn() {
  try {
    const s = localStorage.getItem('educare_sounds')
    return s === null || s === 'true'   // default ON
  } catch { return true }
}

/**
 * Play a multi-note sequence.
 * @param {number[]}  freqs    — array of Hz values
 * @param {number}    stepMs   — gap between notes (ms)
 * @param {number}    durMs    — duration of each note (ms)
 * @param {string}    type     — oscillator type
 * @param {number}    gain     — volume 0–1
 */
function play(freqs, stepMs = 120, durMs = 200, type = 'sine', gain = 0.15) {
  if (!isSoundOn()) return
  const c = getCtx()
  if (!c) return

  freqs.forEach((freq, i) => {
    const osc = c.createOscillator()
    const g   = c.createGain()
    osc.connect(g); g.connect(c.destination)
    osc.type = type
    osc.frequency.setValueAtTime(freq, c.currentTime + i * stepMs / 1000)
    g.gain.setValueAtTime(gain, c.currentTime + i * stepMs / 1000)
    g.gain.exponentialRampToValueAtTime(
      0.001, c.currentTime + i * stepMs / 1000 + durMs / 1000
    )
    osc.start(c.currentTime + i * stepMs / 1000)
    osc.stop(c.currentTime  + i * stepMs / 1000 + durMs / 1000)
  })
}

// ── Named sounds ──────────────────────────────────────────────
export const sound = {
  /** Short positive tick */
  click:   () => play([440],                  0,   80, 'sine',     0.08),

  /** Correct answer */
  correct: () => play([523, 659, 784],       110, 180, 'sine',     0.14),

  /** Wrong answer */
  wrong:   () => play([300, 220],            100, 200, 'sawtooth', 0.08),

  /** Star earned */
  star:    () => play([784, 1047, 1319],     130, 200, 'sine',     0.13),

  /** Session complete fanfare */
  fanfare: () => play([523,659,784,1047,1319],110, 250, 'sine',    0.13),

  /** Timer warning (last 10 seconds) */
  tick:    () => play([880],                  0,  60, 'square',    0.06),

  /** Sequence item shown (memory game) */
  beep: (idx) => {
    const freqs = [261, 329, 392, 523]  // C D E G
    play([freqs[idx % 4] ?? 440],       0, 300, 'sine', 0.16)
  },
}
