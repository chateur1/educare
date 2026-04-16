/**
 * TaskMemory — Working Memory Sequence Recall
 * FIXED:
 *   - startRound() uses sequenceRef (not stale state) when called from setTimeout
 *   - finish() uses scoreRef/starsRef to avoid stale closure
 *   - showSequence async: cancellable on unmount via cancelled flag
 */
import { useState, useCallback, useRef, useEffect } from 'react'
import { sound }      from '@/lib/sound'
import { clsx }       from 'clsx'
import ProgressBar    from './ProgressBar'

const COLORS = [
  { id: 0, bg: 'bg-red-500',    activeBg: '#FCA5A5', label: '🔴' },
  { id: 1, bg: 'bg-blue-500',   activeBg: '#93C5FD', label: '🔵' },
  { id: 2, bg: 'bg-green-500',  activeBg: '#86EFAC', label: '🟢' },
  { id: 3, bg: 'bg-yellow-500', activeBg: '#FDE047', label: '🟡' },
]

const MAX_ROUNDS   = 8
const SHOW_STEP_MS = 600
const GAP_MS       = 300
const AFTER_MS     = 500

function delay(ms) { return new Promise(r => setTimeout(r, ms)) }

export default function TaskMemory({ onComplete }) {
  const [phase,     setPhase]     = useState('intro')
  const [activeIdx, setActiveIdx] = useState(null)
  const [userInput, setUserInput] = useState([])
  const [feedback,  setFeedback]  = useState(null)
  const [round,     setRound]     = useState(1)

  // FIX: use refs for values read inside callbacks/timeouts
  const scoreRef    = useRef(0)
  const starsRef    = useRef(0)
  const sequenceRef = useRef([])           // source of truth for sequence
  const roundRef    = useRef(1)
  const [scoreDisp, setScoreDisp] = useState(0)
  const [starsDisp, setStarsDisp] = useState(0)

  const dataRef     = useRef({ max_sequence_recalled:0, mistakes:0, click_times_ms:[], log:[] })
  const clickStart  = useRef(Date.now())
  const cancelledRef = useRef(false)

  // Reset on mount (fixes React StrictMode double-invoke), set true on real unmount
  useEffect(() => {
    cancelledRef.current = false
    return () => { cancelledRef.current = true }
  }, [])

  const showSequence = useCallback(async (seq) => {
    try {
      setPhase('showing')
      setUserInput([])
      setFeedback(null)
      setActiveIdx(null)
      for (let i = 0; i < seq.length; i++) {
        if (cancelledRef.current) return
        await delay(GAP_MS)
        if (cancelledRef.current) return
        setActiveIdx(seq[i])
        try { sound.beep(seq[i]) } catch {}
        await delay(SHOW_STEP_MS)
        if (cancelledRef.current) return
        setActiveIdx(null)
        await delay(100)
      }
      await delay(AFTER_MS)
      if (cancelledRef.current) return
      setPhase('input')
      clickStart.current = Date.now()
    } catch (err) {
      console.error('[TaskMemory] showSequence error:', err)
    }
  }, [])

  // FIX: startRound reads from sequenceRef, not stale state
  const startRound = useCallback((prevSeq) => {
    const base = prevSeq ?? sequenceRef.current
    const next = [...base, Math.floor(Math.random() * 4)]
    sequenceRef.current = next
    showSequence(next)
  }, [showSequence])

  const finish = useCallback(() => {
    setPhase('done')
    const d = dataRef.current
    onComplete?.({
      max_sequence_recalled: d.max_sequence_recalled,
      mistakes:              d.mistakes,
      click_times_ms:        d.click_times_ms,
      score: scoreRef.current,
      stars: starsRef.current,
    })
  }, [onComplete])

  const handleTap = useCallback((colorIdx) => {
    if (phase !== 'input') return
    const seq = sequenceRef.current      // FIX: always read from ref
    const rt  = Date.now() - clickStart.current
    const newInput = [...userInput, colorIdx]
    setUserInput(newInput)
    dataRef.current.click_times_ms.push(rt)
    clickStart.current = Date.now()

    const pos = newInput.length - 1
    if (newInput[pos] !== seq[pos]) {
      dataRef.current.mistakes++
      dataRef.current.log.push({ round: roundRef.current, correct: false, length: seq.length })
      setFeedback('wrong')
      sound.wrong()
      setPhase('feedback')
      setTimeout(() => {
        if (cancelledRef.current) return
        if (roundRef.current >= MAX_ROUNDS) {
          finish()
        } else {
          roundRef.current++
          setRound(roundRef.current)
          startRound() // reads sequenceRef internally
        }
      }, 1200)
      return
    }

    if (newInput.length === seq.length) {
      dataRef.current.max_sequence_recalled = Math.max(
        dataRef.current.max_sequence_recalled, seq.length
      )
      dataRef.current.log.push({ round: roundRef.current, correct: true, length: seq.length })
      const pts = seq.length * 10
      scoreRef.current += pts
      setScoreDisp(scoreRef.current)
      if (seq.length >= 4) {
        starsRef.current = Math.min(3, starsRef.current + 1)
        setStarsDisp(starsRef.current)
      }
      setFeedback('correct')
      sound.correct()
      setPhase('feedback')
      setTimeout(() => {
        if (cancelledRef.current) return
        if (roundRef.current >= MAX_ROUNDS) {
          finish()
        } else {
          roundRef.current++
          setRound(roundRef.current)
          startRound()
        }
      }, 1000)
    }
  }, [phase, userInput, startRound, finish])

  if (phase === 'intro') return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full text-center animate-slide-up">
        <div className="text-7xl mb-4">🧠</div>
        <h1 className="page-title mb-3">Répète la séquence !</h1>
        <p className="text-xl text-gray-500 mb-6 leading-relaxed">
          Regarde les couleurs s'allumer, puis répète dans le <strong>même ordre</strong> !
        </p>
        <div className="grid grid-cols-2 gap-3 mb-8">
          {COLORS.map(c => (
            <div key={c.id} className={clsx('h-16 rounded-2xl', c.bg)} />
          ))}
        </div>
        <button className="btn-primary w-full" onClick={() => startRound([])}>
          C'est parti ! 🧠
        </button>
      </div>
    </div>
  )

  if (phase === 'done') return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full text-center animate-pop-in">
        <div className="text-7xl mb-3">🏅</div>
        <h2 className="page-title mb-2">Mémoire terminée !</h2>
        <p className="text-gray-500 mb-4">
          Séquence max : <strong>{dataRef.current.max_sequence_recalled}</strong> couleurs
        </p>
        <div className="flex gap-1 justify-center mb-4">
          {[1,2,3].map(i => (
            <span key={i} className={clsx('text-5xl', i <= starsDisp ? 'text-yellow-500' : 'text-gray-200')}>★</span>
          ))}
        </div>
        <p className="text-gray-500 font-semibold">
          Score : <strong className="text-blue-700">{scoreDisp} pts</strong>
        </p>
      </div>
    </div>
  )

  const seq = sequenceRef.current
  const pct = Math.round((round / MAX_ROUNDS) * 100)

  return (
    <div className="min-h-[80vh] flex flex-col p-4">
      <ProgressBar value={pct} max={100} color="blue"
        label={`Manche ${round} / ${MAX_ROUNDS}`} showPct className="mb-4"/>

      <div className="flex-1 flex flex-col items-center justify-center gap-6">
        <div className="text-center h-12 flex items-center justify-center">
          <p className="font-bold text-2xl text-blue-700">
            {phase === 'showing'  && '👀 Regarde bien…'}
            {phase === 'input'    && '👆 Répète dans le même ordre !'}
            {phase === 'feedback' && feedback === 'correct' && '🎉 Parfait !'}
            {phase === 'feedback' && feedback === 'wrong'   && '😅 Presque !'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 w-full max-w-xs">
          {COLORS.map((c, idx) => (
            <button
              key={c.id}
              onClick={() => handleTap(idx)}
              disabled={phase !== 'input'}
              aria-label={`Couleur ${c.label}`}
              style={activeIdx === idx ? { backgroundColor: c.activeBg } : {}}
              className={clsx(
                'h-28 rounded-2xl transition-all duration-150 select-none',
                activeIdx === idx ? 'scale-110 shadow-lg' : c.bg,
                phase === 'input'
                  ? 'cursor-pointer active:scale-90 hover:brightness-110'
                  : 'cursor-default opacity-90',
              )}
            />
          ))}
        </div>

        {phase === 'input' && (
          <div className="flex gap-2 mt-2">
            {seq.map((_, i) => (
              <div key={i} className={clsx(
                'w-3 h-3 rounded-full transition-all',
                i < userInput.length ? 'bg-blue-500 scale-125' : 'bg-gray-200'
              )} />
            ))}
          </div>
        )}

        <div className="flex items-center gap-4">
          <div className="flex gap-1">
            {[1,2,3].map(i => (
              <span key={i} className={clsx('text-2xl', i <= starsDisp ? 'text-yellow-500' : 'text-gray-200')}>★</span>
            ))}
          </div>
          <span className="font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full text-sm">
            {scoreDisp} pts
          </span>
        </div>
      </div>
    </div>
  )
}
